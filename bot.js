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
	console.log(`Ready! Logged in as ${readyClient.user.tag}`);
});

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
