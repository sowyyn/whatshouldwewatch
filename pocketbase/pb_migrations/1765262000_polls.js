/// <reference path="../pb_data/types.d.ts" />
// Issue #10: Abstimmungen in der Gruppe (docs/spec.md 3.7).
// Anlegen, Abstimmen und Beenden nur über eigene Endpunkte (pb_hooks/wsww_polls.pb.js).
// Mitglieder dürfen Abstimmung und Optionen lesen (u. a. für Echtzeit-Updates), einzelne Stimmen nie direkt.

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		const groups = app.findCollectionByNameOrId('groups');

		const polls = new Collection({
			type: 'base',
			name: 'polls',
			listRule: 'group.memberships_via_group.user ?= @request.auth.id',
			viewRule: 'group.memberships_via_group.user ?= @request.auth.id',
			createRule: null,
			updateRule: null,
			deleteRule: null,
			fields: [
				{ type: 'relation', name: 'group', required: true, collectionId: groups.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'relation', name: 'created_by', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: false },
				{ type: 'text', name: 'title', max: 80 },
				{ type: 'date', name: 'deadline', required: true },
				{ type: 'bool', name: 'veto' },
				{ type: 'select', name: 'status', required: true, values: ['open', 'closed'], maxSelect: 1 },
				// Wer schon alle Optionen bewertet hat (nur IDs, keine Stimmen)
				{ type: 'json', name: 'voters', maxSize: 20000 },
				{ type: 'text', name: 'winner', max: 30 },
				{ type: 'bool', name: 'tie_broken' },
				{ type: 'bool', name: 'veto_ignored' },
				{ type: 'json', name: 'results', maxSize: 200000 },
				{ type: 'date', name: 'closed_at' },
				{ type: 'autodate', name: 'created', onCreate: true },
				{ type: 'autodate', name: 'updated', onCreate: true, onUpdate: true }
			],
			indexes: ['CREATE INDEX idx_polls_group_status ON polls (`group`, status)']
		});
		app.save(polls);

		const options = new Collection({
			type: 'base',
			name: 'poll_options',
			listRule: 'poll.group.memberships_via_group.user ?= @request.auth.id',
			viewRule: 'poll.group.memberships_via_group.user ?= @request.auth.id',
			createRule: null,
			updateRule: null,
			deleteRule: null,
			fields: [
				{ type: 'relation', name: 'poll', required: true, collectionId: polls.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'number', name: 'tmdb_id', required: true, onlyInt: true, min: 1 },
				{ type: 'select', name: 'media_type', required: true, values: ['movie', 'tv'], maxSelect: 1 },
				{ type: 'text', name: 'title', max: 300 },
				{ type: 'text', name: 'poster', max: 200 },
				{ type: 'number', name: 'year', onlyInt: true },
				{ type: 'number', name: 'position', onlyInt: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_poll_options_title ON poll_options (poll, media_type, tmdb_id)']
		});
		app.save(options);

		const votes = new Collection({
			type: 'base',
			name: 'votes',
			// keine direkten Zugriffe: Stimmen bleiben bis zum Ende geheim
			listRule: null,
			viewRule: null,
			createRule: null,
			updateRule: null,
			deleteRule: null,
			fields: [
				{ type: 'relation', name: 'poll_option', required: true, collectionId: options.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'number', name: 'value', required: false, onlyInt: true, min: 0, max: 2 },
				{ type: 'autodate', name: 'updated', onCreate: true, onUpdate: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_votes_option_user ON votes (poll_option, user)']
		});
		app.save(votes);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('votes'));
		app.delete(app.findCollectionByNameOrId('poll_options'));
		app.delete(app.findCollectionByNameOrId('polls'));
	}
);
