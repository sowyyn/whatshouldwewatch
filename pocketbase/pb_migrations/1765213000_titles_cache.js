/// <reference path="../pb_data/types.d.ts" />
// Issue #3: Zwischenspeicher für TMDB-Titeldaten (laut TMDB-Nutzungsbedingungen höchstens 6 Monate).
// Nur über die eigenen Endpunkte (pb_hooks/wsww_tmdb.pb.js), kein direkter API-Zugriff.

migrate(
	(app) => {
		const titles = new Collection({
			type: 'base',
			name: 'titles',
			listRule: null,
			viewRule: null,
			createRule: null,
			updateRule: null,
			deleteRule: null,
			fields: [
				{ type: 'number', name: 'tmdb_id', required: true, onlyInt: true },
				{ type: 'select', name: 'media_type', required: true, values: ['movie', 'tv'], maxSelect: 1 },
				{ type: 'json', name: 'data_de', maxSize: 200000 },
				{ type: 'json', name: 'data_en', maxSize: 200000 },
				{ type: 'date', name: 'fetched_de' },
				{ type: 'date', name: 'fetched_en' },
				{ type: 'autodate', name: 'created', onCreate: true },
				{ type: 'autodate', name: 'updated', onCreate: true, onUpdate: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_titles_tmdb ON titles (media_type, tmdb_id)']
		});
		app.save(titles);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('titles'));
	}
);
