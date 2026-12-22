const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MessageFlags } = require('discord.js');
const { loadCommands } = require('../commands');
const play = require('../commands/play');

test('every command has valid slash command data and an execute function', () => {
	const commands = loadCommands();
	assert.deepEqual(commands.map(command => command.data.name).sort(), ['echo', 'ping', 'play']);
	for (const command of commands) {
		assert.equal(typeof command.execute, 'function');
		assert.doesNotThrow(() => command.data.toJSON());
	}
});

function fakeInteraction({ sound, focused = '', voiceChannel = null } = {}) {
	const calls = [];
	return {
		calls,
		guildId: 'guild-1',
		guild: { members: { me: {} } },
		member: { voice: { channel: voiceChannel } },
		options: { getString: () => sound, getFocused: () => focused },
		reply: async message => calls.push(['reply', message]),
		deferReply: async () => calls.push(['deferReply']),
		editReply: async message => calls.push(['editReply', message]),
		respond: async choices => calls.push(['respond', choices]),
	};
}

test('/play with an unknown sound lists the sounds, only to the user', async () => {
	const interaction = fakeInteraction({ sound: 'findes_ikke' });
	await play.execute(interaction);
	assert.equal(interaction.calls.length, 1);
	const [kind, message] = interaction.calls[0];
	assert.equal(kind, 'reply');
	assert.equal(message.flags, MessageFlags.Ephemeral);
	assert.match(message.content, /Hov! Den lyd har jeg ikke/);
	assert.match(message.content, /`bjarke`/);
	assert.ok(message.content.length <= 2000);
});

test('/play when the user is not in a voice channel says so instead of crashing', async () => {
	const interaction = fakeInteraction({ sound: 'bjarke' });
	await play.execute(interaction);
	assert.deepEqual(interaction.calls.map(([kind]) => kind), ['reply']);
	assert.match(interaction.calls[0][1].content, /voice-kanal/);
	assert.equal(interaction.calls[0][1].flags, MessageFlags.Ephemeral);
});

test('/play when the bot may not join the channel says so', async () => {
	const voiceChannel = {
		joinable: false,
		permissionsFor: () => ({ has: () => true }),
		toString: () => '<#123>',
	};
	const interaction = fakeInteraction({ sound: 'bjarke', voiceChannel });
	await play.execute(interaction);
	assert.deepEqual(interaction.calls.map(([kind]) => kind), ['reply']);
	assert.match(interaction.calls[0][1].content, /ikke lov/);
});

test('autocomplete suggests matching sounds', async () => {
	const interaction = fakeInteraction({ focused: 'godt' });
	await play.autocomplete(interaction);
	const [[kind, choices]] = interaction.calls;
	assert.equal(kind, 'respond');
	assert.deepEqual(choices.map(choice => choice.value), ['godt_lide', 'godt_spillet']);
});
