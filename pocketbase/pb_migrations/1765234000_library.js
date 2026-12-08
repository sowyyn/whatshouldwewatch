/// <reference path="../pb_data/types.d.ts" />
// Issue #4: persönliche Bibliothek (docs/spec.md 3.3, 4.2).
// Ein Eintrag pro Person und Titel: gesehen (mit Bewertung 1–10), Watchlist oder kein Interesse.
// title/poster/year sind eine Kopie aus TMDB, damit Listen ohne TMDB-Abfragen auskommen.

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		const own = 'user = @request.auth.id';

		const library = new Collection({
			type: 'base',
			name: 'library',
			// Vorerst nur die eigenen Einträge; Gruppen (#8) erweitern das Lesen
			listRule: own,
			viewRule: own,
			createRule: "@request.auth.collectionName = 'users' && @request.body.user = @request.auth.id",
			updateRule: own + ' && (@request.body.user:isset = false || @request.body.user = @request.auth.id)',
			deleteRule: own,
			fields: [
				{ type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'number', name: 'tmdb_id', required: true, onlyInt: true, min: 1 },
				{ type: 'select', name: 'media_type', required: true, values: ['movie', 'tv'], maxSelect: 1 },
				{ type: 'select', name: 'status', required: true, values: ['seen', 'watchlist', 'not_interested'], maxSelect: 1 },
				{ type: 'number', name: 'rating', onlyInt: true, min: 1, max: 10 },
				{ type: 'date', name: 'seen_on' },
				{ type: 'number', name: 'season', onlyInt: true, min: 1, max: 100 },
				{ type: 'text', name: 'title', max: 300 },
				{ type: 'text', name: 'poster', max: 200 },
				{ type: 'number', name: 'year', onlyInt: true },
				{ type: 'autodate', name: 'created', onCreate: true },
				{ type: 'autodate', name: 'updated', onCreate: true, onUpdate: true }
			],
			indexes: [
				'CREATE UNIQUE INDEX idx_library_user_title ON library (user, media_type, tmdb_id)',
				'CREATE INDEX idx_library_user_status ON library (user, status)'
			]
		});
		app.save(library);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('library'));
	}
);
