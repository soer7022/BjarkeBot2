const { SlashCommandBuilder } = require('discord.js');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('echo')
		.setDescription('Replies with your input!')
		.addStringOption(option =>
			option.setName('input')
				.setDescription('The input to echo back')
				.setRequired(true)),
	async execute(interaction) {
		await interaction.reply({
			content: `You said: ${interaction.options.getString('input', true)}`,
			// Don't let /echo be used to ping @everyone or roles.
			allowedMentions: { parse: [] },
		});
	},
};
