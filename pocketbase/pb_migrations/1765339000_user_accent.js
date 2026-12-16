/// <reference path="../pb_data/types.d.ts" />
// Gewählte Akzentfarbe der Person (Schlüssel aus web/src/lib/accent.ts, leer = Bernstein)

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.add(new TextField({ name: 'accent', max: 20, pattern: '^[a-z]*$' }));
		app.save(users);
	},
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.removeByName('accent');
		app.save(users);
	}
);
