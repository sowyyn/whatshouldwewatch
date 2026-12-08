/// <reference path="../pb_data/types.d.ts" />
// IMDb-, Rotten-Tomatoes- und Metacritic-Werte (über OMDb) im Zwischenspeicher „titles“.

migrate(
	(app) => {
		const titles = app.findCollectionByNameOrId('titles');
		titles.fields.add(new JSONField({ name: 'ratings', maxSize: 5000 }));
		titles.fields.add(new DateField({ name: 'fetched_ratings' }));
		app.save(titles);
	},
	(app) => {
		const titles = app.findCollectionByNameOrId('titles');
		titles.fields.removeByName('ratings');
		titles.fields.removeByName('fetched_ratings');
		app.save(titles);
	}
);
