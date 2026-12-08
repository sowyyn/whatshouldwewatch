/// <reference path="../pb_data/types.d.ts" />
// Genres für Bibliothekseinträge: beim Anlegen setzen (auch für „Haben wir geschaut“), ältere nachtragen.

onRecordCreate((e) => {
	const tmdb = require(`${__hooks}/wsww_tmdb.js`);
	const current = e.record.get('genres');
	if (!current || !current.length) {
		const keys = tmdb.genresFor(e.app, e.record.getString('media_type'), e.record.getInt('tmdb_id'));
		if (keys) e.record.set('genres', keys);
	}
	e.next();
}, 'library');

// Einträge ohne Genres (von vor dem Genre-Filter oder wenn TMDB kurz nicht erreichbar war)
cronAdd('wsww_library_genres', '*/10 * * * *', () => {
	const tmdb = require(`${__hooks}/wsww_tmdb.js`);
	try {
		tmdb.fillLibraryGenres($app, 40);
	} catch (err) {
		console.log('wsww_library_genres', err);
	}
});

$app.rootCmd.addCommand(
	new Command({
		use: 'fill-genres',
		short: 'Trägt fehlende Genres in der Bibliothek nach',
		run: () => {
			const tmdb = require(`${__hooks}/wsww_tmdb.js`);
			let total = 0;
			for (let i = 0; i < 50; i++) {
				const r = tmdb.fillLibraryGenres($app, 40);
				total += r.filled;
				if (r.checked === 0 || r.filled === 0) break;
			}
			console.log(`Genres nachgetragen: ${total}`);
		}
	})
);
