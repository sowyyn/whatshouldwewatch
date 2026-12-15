/// <reference path="../pb_data/types.d.ts" />
// Genres für Bibliothekseinträge: beim Anlegen setzen (auch für „Haben wir geschaut“), ältere nachtragen.

onRecordCreate((e) => {
	// Achtung: Hook-Funktionen sehen keine Konstanten von außerhalb (PocketBase führt sie isoliert aus)
	const LIBRARY_MAX = 6000; // Höchstzahl Einträge je Person (Schutz gegen Massen-Anlegen; normal sind einige Hundert)
	const tmdb = require(`${__hooks}/wsww_tmdb.js`);
	const type = e.record.getString('media_type');
	const id = e.record.getInt('tmdb_id');
	// Feldprüfung läuft erst nach diesem Hook: ungültige Werte gar nicht erst an TMDB schicken
	if ((type !== 'movie' && type !== 'tv') || !(id > 0)) return e.next();
	const user = e.record.getString('user');
	if (user && e.app.countRecords('library', $dbx.hashExp({ user })) >= LIBRARY_MAX) throw new BadRequestError('library_full');
	const info = tmdb.infoFor(e.app, type, id);
	if (info) {
		e.record.set('genres', info.genres);
		e.record.set('vote', info.vote);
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
		short: 'Trägt fehlende Genres und TMDB-Bewertungen in der Bibliothek nach',
		run: () => {
			const tmdb = require(`${__hooks}/wsww_tmdb.js`);
			// Einmalig für alle Einträge ohne TMDB-Bewertung: Genres leeren, damit sie neu geholt werden
			$app.db().newQuery("UPDATE library SET genres = NULL WHERE vote IS NULL OR vote = 0").execute();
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
