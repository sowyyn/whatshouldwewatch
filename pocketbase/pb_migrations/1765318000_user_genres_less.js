/// <reference path="../pb_data/types.d.ts" />
// Genres, die eine Person weniger sehen will (App-Schlüssel wie bei users.genres)

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.add(new JSONField({ name: 'genres_less', maxSize: 2000 }));
		app.save(users);
	},
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.removeByName('genres_less');
		app.save(users);
	}
);
