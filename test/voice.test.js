const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { AudioPlayerStatus, createAudioResource, generateDependencyReport } = require('@discordjs/voice');
const { GuildSoundboard, LEAVE_DELAY_MS } = require('../voice');
const { listSounds } = require('../sounds');

function fakeConnection() {
	return {
		destroyed: false,
		state: { status: 'ready' },
		destroy() {
			this.destroyed = true;
			this.state = { status: 'destroyed' };
		},
	};
}

const playingState = { status: AudioPlayerStatus.Playing, resource: { metadata: { title: 'test' } } };

test('leaves the voice channel a few seconds after a sound finishes', t => {
	mock.timers.enable({ apis: ['setTimeout'] });
	t.after(() => mock.timers.reset());

	const board = new GuildSoundboard('guild-1');
	const connection = fakeConnection();
	board.connection = connection;
	board.channelId = 'channel-1';

	board.player.emit(AudioPlayerStatus.Idle);
	mock.timers.tick(LEAVE_DELAY_MS - 1);
	assert.equal(connection.destroyed, false, 'still there right after the sound');

	mock.timers.tick(1);
	assert.equal(connection.destroyed, true, 'gone after the delay');
	assert.equal(board.connection, null);
});

test('a new sound before the delay keeps the bot in the channel', t => {
	mock.timers.enable({ apis: ['setTimeout'] });
	t.after(() => mock.timers.reset());

	const board = new GuildSoundboard('guild-2');
	const connection = fakeConnection();
	board.connection = connection;

	board.player.emit(AudioPlayerStatus.Idle);
	mock.timers.tick(LEAVE_DELAY_MS / 2);
	board.player.emit(AudioPlayerStatus.Playing, {}, playingState);
	mock.timers.tick(LEAVE_DELAY_MS * 2);
	assert.equal(connection.destroyed, false);
});

test('voice dependencies are available (ffmpeg with opus, encryption, DAVE)', () => {
	const report = generateDependencyReport();
	assert.match(report, /native crypto support for aes-256-gcm: yes/);
	assert.match(report, /@snazzah\/davey: \d/);
	assert.match(report, /libopus: yes/);
});

test('every sound file can be turned into Discord audio', async () => {
	for (const sound of listSounds()) {
		const resource = createAudioResource(sound.file);
		const stream = resource.playStream;
		let packet = stream.read();
		if (!packet) {
			// Rejects on a stream error or after 10 seconds.
			await once(stream, 'readable', { signal: AbortSignal.timeout(10_000) });
			packet = stream.read();
		}
		assert.ok(Buffer.isBuffer(packet) && packet.length > 0, `${sound.name} produced audio`);
		stream.destroy();
	}
});
