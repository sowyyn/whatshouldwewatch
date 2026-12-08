/// <reference path="../pb_data/types.d.ts" />
// Welche Staffeln einer Serie gesehen wurden: Liste von Staffelnummern, leer = ganze Serie.
// Ersetzt das alte Feld „season“ (bis zu welcher Staffel); alte Werte werden übernommen (N → 1…N).

migrate(
	(app) => {
		const library = app.findCollectionByNameOrId('library');
		library.fields.add(new JSONField({ name: 'seasons', maxSize: 2000 }));
		app.save(library);
		app.findRecordsByFilter('library', 'season > 0', '', 10000, 0).forEach((r) => {
			const n = r.getInt('season');
			r.set('seasons', Array.from({ length: n }, (_, i) => i + 1));
			app.saveNoValidate(r);
		});
	},
	(app) => {
		const library = app.findCollectionByNameOrId('library');
		library.fields.removeByName('seasons');
		app.save(library);
	}
);
