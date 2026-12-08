/// <reference path="../pb_data/types.d.ts" />
// Issue #14: Personenseiten teilen sich den Zwischenspeicher „titles“ (media_type = person).

migrate(
	(app) => {
		const titles = app.findCollectionByNameOrId('titles');
		titles.fields.getByName('media_type').values = ['movie', 'tv', 'person'];
		titles.fields.getByName('data_de').maxSize = 2000000;
		titles.fields.getByName('data_en').maxSize = 2000000;
		app.save(titles);
	},
	(app) => {
		app.db().newQuery("DELETE FROM titles WHERE media_type = 'person'").execute();
		const titles = app.findCollectionByNameOrId('titles');
		titles.fields.getByName('media_type').values = ['movie', 'tv'];
		app.save(titles);
	}
);
