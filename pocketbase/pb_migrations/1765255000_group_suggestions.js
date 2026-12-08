/// <reference path="../pb_data/types.d.ts" />
// Issue #9: Titel, die jemand der Gruppe direkt vorschlägt (Spec 3.6, Quelle 3).

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		const groups = app.findCollectionByNameOrId('groups');
		const member = 'group.memberships_via_group.user ?= @request.auth.id';
		const c = new Collection({
			type: 'base',
			name: 'group_suggestions',
			listRule: member,
			viewRule: member,
			createRule: `${member} && @request.body.suggested_by = @request.auth.id`,
			updateRule: null,
			deleteRule: 'suggested_by = @request.auth.id || group.owner = @request.auth.id',
			fields: [
				{ type: 'relation', name: 'group', required: true, collectionId: groups.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'number', name: 'tmdb_id', required: true, onlyInt: true, min: 1 },
				{ type: 'select', name: 'media_type', required: true, values: ['movie', 'tv'], maxSelect: 1 },
				{ type: 'relation', name: 'suggested_by', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'text', name: 'title', max: 300 },
				{ type: 'text', name: 'poster', max: 200 },
				{ type: 'number', name: 'year', onlyInt: true },
				{ type: 'autodate', name: 'created', onCreate: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_group_suggestions_title ON group_suggestions (`group`, media_type, tmdb_id)']
		});
		app.save(c);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('group_suggestions'));
	}
);
