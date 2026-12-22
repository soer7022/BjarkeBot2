const {
	AudioPlayerStatus,
	NoSubscriberBehavior,
	VoiceConnectionStatus,
	createAudioPlayer,
	createAudioResource,
	entersState,
	joinVoiceChannel,
} = require('@discordjs/voice');

// How long the bot stays in the channel after a sound ends, so a quick
// follow-up /play doesn't make it leave and rejoin.
const LEAVE_DELAY_MS = 5_000;
// A voice connection is normally ready in 1-3 seconds. If it hangs, leaving
// and joining again usually fixes it, so try twice before giving up.
const CONNECT_TIMEOUT_MS = 8_000;
const CONNECT_ATTEMPTS = 2;
const START_TIMEOUT_MS = 10_000;
const DEBUG = Boolean(process.env.DEBUG_EVENTS);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** One audio player and voice connection per server. */
class GuildSoundboard {
	constructor(guildId) {
		this.guildId = guildId;
		this.connection = null;
		this.channelId = null;
		this.leaveTimer = null;

		this.player = createAudioPlayer({
			behaviors: { noSubscriber: NoSubscriberBehavior.Stop },
		});
		this.player.on(AudioPlayerStatus.Playing, (_oldState, newState) => {
			this.cancelLeave();
			console.log(`[${this.guildId}] Playing ${newState.resource.metadata.title}`);
		});
		// Idle = the sound finished (or failed). Leave the channel shortly after.
		this.player.on(AudioPlayerStatus.Idle, () => this.scheduleLeave());
		this.player.on('error', error => {
			console.error(`[${this.guildId}] Audio error with ${error.resource.metadata.title}:`, error.message);
		});
	}

	/** Joins the channel (if needed) and plays the file. Resolves once the sound has started. */
	async play(channel, file, title) {
		this.cancelLeave();
		const connection = await this.connect(channel);
		connection.subscribe(this.player);
		this.player.play(createAudioResource(file, { metadata: { title } }));
		await entersState(this.player, AudioPlayerStatus.Playing, START_TIMEOUT_MS);
	}

	async connect(channel) {
		// Already somewhere else in this server: leave first, then join the new channel.
		if (this.connection && this.channelId !== channel.id) this.leave();

		for (let attempt = 1; ; attempt++) {
			let connection = this.connection;
			if (!connection) {
				connection = joinVoiceChannel({
					channelId: channel.id,
					guildId: channel.guild.id,
					adapterCreator: channel.guild.voiceAdapterCreator,
					debug: DEBUG,
				});
				this.connection = connection;
				this.channelId = channel.id;
				this.watch(connection);
			}

			try {
				await entersState(connection, VoiceConnectionStatus.Ready, CONNECT_TIMEOUT_MS);
				return connection;
			}
			catch (error) {
				console.warn(`[${this.guildId}] Voice connection stuck in "${connection.state.status}" after ${CONNECT_TIMEOUT_MS / 1000}s (attempt ${attempt} of ${CONNECT_ATTEMPTS})`);
				if (connection === this.connection) this.leave();
				else if (connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
				if (attempt >= CONNECT_ATTEMPTS) {
					throw new Error(`Could not connect to voice channel ${channel.id}`, { cause: error });
				}
				// Give Discord a moment to register that we left before joining again.
				await sleep(1_000);
			}
		}
	}

	watch(connection) {
		connection.on('stateChange', (oldState, newState) => {
			if (oldState.status !== newState.status) {
				console.log(`[${this.guildId}] Voice ${oldState.status} -> ${newState.status}`);
			}
		});
		if (DEBUG) connection.on('debug', message => console.log(`[${this.guildId}] [voice debug] ${message}`));
		connection.on(VoiceConnectionStatus.Disconnected, async () => {
			try {
				// Being moved to another channel looks like this; Discord reconnects us by itself.
				await Promise.race([
					entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
					entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
				]);
			}
			catch {
				// Kicked or the channel was deleted.
				if (connection === this.connection) this.leave();
				else if (connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
			}
		});
		connection.on(VoiceConnectionStatus.Destroyed, () => {
			if (connection !== this.connection) return;
			this.connection = null;
			this.channelId = null;
			this.cancelLeave();
			this.player.stop(true);
		});
		connection.on('error', error => console.error(`[${this.guildId}] Voice connection error:`, error));
	}

	scheduleLeave() {
		this.cancelLeave();
		this.leaveTimer = setTimeout(() => this.leave(), LEAVE_DELAY_MS);
	}

	cancelLeave() {
		clearTimeout(this.leaveTimer);
		this.leaveTimer = null;
	}

	leave() {
		this.cancelLeave();
		const connection = this.connection;
		this.connection = null;
		this.channelId = null;
		if (connection && connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
	}
}

const soundboards = new Map();

function getSoundboard(guildId) {
	if (!soundboards.has(guildId)) soundboards.set(guildId, new GuildSoundboard(guildId));
	return soundboards.get(guildId);
}

module.exports = { getSoundboard, GuildSoundboard, LEAVE_DELAY_MS };
