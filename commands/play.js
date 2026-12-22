const { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');
const { findSound, listSounds, searchSounds } = require('../sounds');
const { getSoundboard } = require('../voice');

const MAX_MESSAGE_LENGTH = 2000;

function soundListMessage() {
	const header = 'Hov! Den lyd har jeg ikke, du kan vælge mellem:\n';
	const names = listSounds().map(sound => `\`${sound.name}\``).join(', ');
	const message = header + names;
	return message.length <= MAX_MESSAGE_LENGTH ? message : message.slice(0, MAX_MESSAGE_LENGTH - 1) + '…';
}

module.exports = {
	data: new SlashCommandBuilder()
		.setName('play')
		.setDescription('Afspil lyd')
		.setContexts(InteractionContextType.Guild)
		.addStringOption(option =>
			option.setName('sound')
				.setDescription('Navn på lyd')
				.setRequired(true)
				.setAutocomplete(true)),

	async execute(interaction) {
		const name = interaction.options.getString('sound', true);
		const sound = findSound(name);
		if (!sound) {
			await interaction.reply({ content: soundListMessage(), flags: MessageFlags.Ephemeral });
			return;
		}

		const channel = interaction.member?.voice?.channel;
		if (!channel) {
			await interaction.reply({ content: 'Du skal være i en voice-kanal, før jeg kan råbe ad dig.', flags: MessageFlags.Ephemeral });
			return;
		}

		const permissions = channel.permissionsFor(interaction.guild.members.me);
		if (!channel.joinable || !permissions?.has(PermissionFlagsBits.Speak)) {
			await interaction.reply({ content: `Jeg har ikke lov til at joine og tale i ${channel}.`, flags: MessageFlags.Ephemeral });
			return;
		}

		// Joining voice can take longer than the 3 seconds Discord gives us to answer.
		await interaction.deferReply();
		try {
			await getSoundboard(interaction.guildId).play(channel, sound.file, sound.name);
			await interaction.editReply(`Spiller ${sound.name}`);
		}
		catch (error) {
			console.error(error);
			await interaction.editReply('Jeg kunne ikke afspille lyden. Prøv igen om lidt.');
		}
	},

	async autocomplete(interaction) {
		const matches = searchSounds(interaction.options.getFocused());
		await interaction.respond(matches.map(sound => ({ name: sound.name, value: sound.name })));
	},
};
