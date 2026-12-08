/// <reference path="../pb_data/types.d.ts" />
// TMDB-Bewertung je Bibliothekseintrag (für die kleine Wertung auf den Karten)
// und Top 10 Filme bzw. Serien je Person (Liste von { id, type, title, poster, year }).

migrate(
	(app) => {
		const library = app.findCollectionByNameOrId('library');
		library.fields.add(new NumberField({ name: 'vote', min: 0, max: 10 }));
		app.save(library);

		const users = app.findCollectionByNameOrId('users');
		users.fields.add(new JSONField({ name: 'top_movie', maxSize: 10000 }));
		users.fields.add(new JSONField({ name: 'top_tv', maxSize: 10000 }));
		app.save(users);
	},
	(app) => {
		const library = app.findCollectionByNameOrId('library');
		library.fields.removeByName('vote');
		app.save(library);
		const users = app.findCollectionByNameOrId('users');
		users.fields.removeByName('top_movie');
		users.fields.removeByName('top_tv');
		app.save(users);
	}
);
