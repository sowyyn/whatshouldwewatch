/// <reference path="../pb_data/types.d.ts" />
// Issue #11: „Haben wir geschaut“ (docs/spec.md 3.8). Ein Eintrag pro gemeinsamem Filmabend.
// Anlegen über /api/wsww/polls/{id}/watched (trägt den Titel bei allen Anwesenden als gesehen ein).

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		const groups = app.findCollectionByNameOrId('groups');
		const polls = app.findCollectionByNameOrId('polls');
		const member = 'group.memberships_via_group.user ?= @request.auth.id';
		const c = new Collection({
			type: 'base',
			name: 'watch_events',
			listRule: member,
			viewRule: member,
			createRule: null,
			updateRule: null,
			deleteRule: null,
			fields: [
				{ type: 'relation', name: 'group', required: true, collectionId: groups.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'relation', name: 'poll', collectionId: polls.id, maxSelect: 1, cascadeDelete: false },
				{ type: 'number', name: 'tmdb_id', required: true, onlyInt: true, min: 1 },
				{ type: 'select', name: 'media_type', required: true, values: ['movie', 'tv'], maxSelect: 1 },
				{ type: 'text', name: 'title', max: 300 },
				{ type: 'text', name: 'poster', max: 200 },
				{ type: 'number', name: 'year', onlyInt: true },
				{ type: 'relation', name: 'attendees', collectionId: users.id, maxSelect: 100, cascadeDelete: false },
				{ type: 'relation', name: 'recorded_by', collectionId: users.id, maxSelect: 1, cascadeDelete: false },
				{ type: 'date', name: 'watched_on', required: true },
				{ type: 'autodate', name: 'created', onCreate: true }
			],
			indexes: ["CREATE UNIQUE INDEX idx_watch_events_poll ON watch_events (poll) WHERE poll != ''"]
		});
		app.save(c);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('watch_events'));
	}
);
