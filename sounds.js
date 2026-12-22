const fs = require('node:fs');
const path = require('node:path');

const soundDir = path.join(__dirname, 'sound');

// Discord sends text as NFC, but file names on some systems are NFD (å = a + ring),
// so normalise both sides before comparing.
const normalise = text => text.normalize('NFC').toLowerCase();

/** All playable sounds, read fresh each time so new mp3 files show up without a restart. */
function listSounds() {
	return fs.readdirSync(soundDir)
		.filter(file => path.extname(file).toLowerCase() === '.mp3')
		.map(file => ({
			name: path.basename(file, path.extname(file)).normalize('NFC'),
			file: path.join(soundDir, file),
		}))
		.sort((a, b) => a.name.localeCompare(b.name, 'da'));
}

/** Finds a sound by name (case-insensitive). Only names from the sound folder match. */
function findSound(name) {
	const wanted = normalise(name ?? '');
	return listSounds().find(sound => normalise(sound.name) === wanted) ?? null;
}

/** Up to 25 sounds for autocomplete: names that start with the text first, then names that contain it. */
function searchSounds(query, limit = 25) {
	const text = normalise(query ?? '');
	const sounds = listSounds();
	const starts = sounds.filter(sound => normalise(sound.name).startsWith(text));
	const contains = sounds.filter(sound => !normalise(sound.name).startsWith(text) && normalise(sound.name).includes(text));
	return [...starts, ...contains].slice(0, limit);
}

module.exports = { soundDir, listSounds, findSound, searchSounds };
