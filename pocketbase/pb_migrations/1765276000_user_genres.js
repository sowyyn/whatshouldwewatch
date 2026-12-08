/// <reference path="../pb_data/types.d.ts" />
// Lieblingsgenres einer Person (Schlüssel aus wsww_tmdb.js GENRES), für mehr Abwechslung beim Wischen.

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.add(new JSONField({ name: 'genres', maxSize: 2000 }));
		app.save(users);
	},
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.removeByName('genres');
		app.save(users);
	}
);
