const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { soundDir, listSounds, findSound, searchSounds } = require('../sounds');

test('lists every mp3 in the sound folder', () => {
	const files = fs.readdirSync(soundDir).filter(file => file.endsWith('.mp3'));
	const sounds = listSounds();
	assert.equal(sounds.length, files.length);
	assert.ok(sounds.some(sound => sound.name === 'bjarke'));
	assert.ok(sounds.some(sound => sound.name === 'gåde'), 'names with æøå work');
});

test('finds sounds by name, ignoring case', () => {
	assert.equal(findSound('bjarke')?.name, 'bjarke');
	assert.equal(findSound('BJARKE')?.name, 'bjarke');
	assert.equal(findSound('lån')?.name, 'lån');
	assert.equal(findSound('gåde'.normalize('NFD'))?.name, 'gåde', 'decomposed å still matches');
});

test('does not find unknown sounds or paths outside the folder', () => {
	assert.equal(findSound('findes_ikke'), null);
	assert.equal(findSound('../package'), null);
	assert.equal(findSound(''), null);
	assert.equal(findSound(null), null);
});

test('search puts names that start with the text before names that contain it', () => {
	const names = searchSounds('s').map(sound => sound.name);
	const firstContains = names.findIndex(name => !name.startsWith('s'));
	assert.ok(names.length > 0);
	if (firstContains !== -1) {
		assert.ok(names.slice(firstContains).every(name => !name.startsWith('s')));
	}
	assert.ok(names.includes('18_sekunder'), 'matches inside the name too');
});

test('search returns at most 25 results (Discord limit)', () => {
	assert.equal(searchSounds('').length, Math.min(25, listSounds().length));
});
