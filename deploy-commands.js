// Registers the slash commands with Discord. Run it once, and again whenever a
// command's name, description or options change: `npm run deploy`.
// Adding mp3 files does not need a redeploy; autocomplete reads the folder live.
const { REST, Routes } = require('discord.js');
const { token, clientId, guildId } = require('./config');
const { loadCommands } = require('./commands');

if (!token || !clientId) {
	console.error('Missing token or clientId. Set DISCORD_TOKEN and DISCORD_CLIENT_ID, or fill in config.json.');
	process.exit(1);
}

const commands = loadCommands().map(command => command.data.toJSON());
const rest = new REST().setToken(token);

// With a guildId the commands appear in that server right away;
// without one they are registered globally.
const route = guildId
	? Routes.applicationGuildCommands(clientId, guildId)
	: Routes.applicationCommands(clientId);

rest.put(route, { body: commands })
	.then(data => console.log(`Registered ${data.length} commands ${guildId ? `in server ${guildId}` : 'globally'}.`))
	.catch(error => {
		console.error(error);
		process.exitCode = 1;
	});
