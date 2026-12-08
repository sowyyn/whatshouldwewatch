/// <reference path="../pb_data/types.d.ts" />
// Issue #7: ähnliche Titel (TMDB-Empfehlungen) pro Titel und Sprache zwischenspeichern.

migrate(
	(app) => {
		const titles = app.findCollectionByNameOrId('titles');
		titles.fields.add(new JSONField({ name: 'similar_de', maxSize: 200000 }));
		titles.fields.add(new JSONField({ name: 'similar_en', maxSize: 200000 }));
		titles.fields.add(new DateField({ name: 'fetched_similar_de' }));
		titles.fields.add(new DateField({ name: 'fetched_similar_en' }));
		app.save(titles);
	},
	(app) => {
		const titles = app.findCollectionByNameOrId('titles');
		for (const n of ['similar_de', 'similar_en', 'fetched_similar_de', 'fetched_similar_en']) titles.fields.removeByName(n);
		app.save(titles);
	}
);
