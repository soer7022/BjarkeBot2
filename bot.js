const { Client, Collection, Events, GatewayIntentBits, MessageFlags } = require('discord.js');
const { token } = require('./config');
const { loadCommands } = require('./commands');

if (!token) {
	console.error('No bot token. Set DISCORD_TOKEN or add "token" to config.json (see config_template.json).');
	process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] });

client.commands = new Collection();
for (const command of loadCommands()) {
	client.commands.set(command.data.name, command);
}

client.once(Events.ClientReady, readyClient => {
	console.log(`Ready! Logged in as ${readyClient.user.tag} in ${readyClient.guilds.cache.size} servers`);
});

// Connection problems, so a silent bot shows up in the logs.
client.on(Events.ShardDisconnect, event => console.warn('Disconnected from Discord:', event.code, event.reason));
client.on(Events.ShardReconnecting, () => console.warn('Reconnecting to Discord...'));
client.on(Events.ShardResume, () => console.log('Reconnected to Discord.'));
client.on(Events.ShardError, error => console.error('Connection error:', error));
client.on(Events.Warn, message => console.warn('Warning:', message));
client.on(Events.Error, error => console.error('Client error:', error));

// DEBUG_EVENTS=1 logs the type of every event Discord sends.
if (process.env.DEBUG_EVENTS) {
	client.on(Events.Raw, packet => {
		if (packet.t) console.log('[event]', packet.t);
	});
}

client.on(Events.InteractionCreate, async interaction => {
	const command = client.commands.get(interaction.commandName);
	if (!command) return;

	if (interaction.isAutocomplete()) {
		try {
			await command.autocomplete?.(interaction);
		}
		catch (error) {
			console.error(error);
		}
		return;
	}

	if (!interaction.isChatInputCommand()) return;

	try {
		console.log('Executing command', interaction.commandName, 'for user', interaction.user.username);
		await command.execute(interaction);
	}
	catch (error) {
		console.error(error);
		const reply = { content: 'There was an error while executing this command!', flags: MessageFlags.Ephemeral };
		try {
			if (interaction.replied || interaction.deferred) await interaction.followUp(reply);
			else await interaction.reply(reply);
		}
		catch (replyError) {
			console.error(replyError);
		}
	}
});

client.login(token);
