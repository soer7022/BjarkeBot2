const fs = require('node:fs');
const path = require('node:path');

/** Loads every command module in this folder (except this file). */
function loadCommands() {
	return fs.readdirSync(__dirname)
		.filter(file => file.endsWith('.js') && file !== 'index.js')
		.map(file => require(path.join(__dirname, file)));
}

module.exports = { loadCommands };
