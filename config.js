// Settings come from environment variables first (handy for Docker),
// then from config.json (handy when running locally).
let file = {};
try {
	file = require('./config.json');
}
catch (error) {
	if (error.code !== 'MODULE_NOT_FOUND') throw error;
}

module.exports = {
	token: process.env.DISCORD_TOKEN || file.token,
	clientId: process.env.DISCORD_CLIENT_ID || file.clientId,
	// Optional: register commands in one server only (shows up instantly).
	guildId: process.env.DISCORD_GUILD_ID || file.guildId,
};
