/// <reference path="../pb_data/types.d.ts" />
// Genres je Bibliothekseintrag (App-Schlüssel wie in wsww_tmdb.js GENRES), für den Genre-Filter.
// Werden beim Speichern vom Server gesetzt; ältere Einträge füllt ein Cronjob nach.

migrate(
	(app) => {
		const library = app.findCollectionByNameOrId('library');
		library.fields.add(new JSONField({ name: 'genres', maxSize: 2000 }));
		app.save(library);
	},
	(app) => {
		const library = app.findCollectionByNameOrId('library');
		library.fields.removeByName('genres');
		app.save(library);
	}
);
