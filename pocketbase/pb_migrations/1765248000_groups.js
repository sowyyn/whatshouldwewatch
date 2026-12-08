/// <reference path="../pb_data/types.d.ts" />
// Issue #8: Gruppen und Mitgliedschaften (docs/spec.md 3.5).
// Mitglieder einer Gruppe sehen sich gegenseitig (Name) und gegenseitig ihre Bibliotheken.

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');

		const groups = new Collection({
			type: 'base',
			name: 'groups',
			fields: [
				{ type: 'text', name: 'name', required: true, min: 1, max: 60 },
				{ type: 'relation', name: 'owner', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: false },
				{ type: 'autodate', name: 'created', onCreate: true },
				{ type: 'autodate', name: 'updated', onCreate: true, onUpdate: true }
			]
		});
		app.save(groups);

		const memberships = new Collection({
			type: 'base',
			name: 'memberships',
			fields: [
				{ type: 'relation', name: 'group', required: true, collectionId: groups.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
				{ type: 'autodate', name: 'created', onCreate: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_memberships_group_user ON memberships (`group`, user)']
		});
		app.save(memberships);

		// Regeln (erst jetzt, weil sie sich gegenseitig referenzieren)
		const isMember = 'memberships_via_group.user ?= @request.auth.id';
		groups.listRule = isMember;
		groups.viewRule = isMember;
		groups.createRule = null; // über /api/wsww/groups (legt Mitgliedschaft mit an)
		groups.updateRule = 'owner = @request.auth.id && (@request.body.owner:isset = false || @request.body.owner = @request.auth.id)';
		groups.deleteRule = 'owner = @request.auth.id';
		app.save(groups);

		memberships.listRule = 'group.memberships_via_group.user ?= @request.auth.id';
		memberships.viewRule = 'group.memberships_via_group.user ?= @request.auth.id';
		memberships.createRule = null; // nur über Einladungen
		memberships.updateRule = null;
		// selbst austreten oder als Ersteller/in entfernen
		memberships.deleteRule = 'user = @request.auth.id || group.owner = @request.auth.id';
		app.save(memberships);

		// Personen sehen sich, wenn sie eine Gruppe teilen (nur sichtbare Felder: Name usw., E-Mail bleibt verborgen)
		const sharesGroup = 'memberships_via_user.group.memberships_via_group.user ?= @request.auth.id';
		users.listRule = `id = @request.auth.id || ${sharesGroup}`;
		users.viewRule = `id = @request.auth.id || ${sharesGroup}`;
		app.save(users);

		// Bibliotheken: eigene und die von Leuten aus gemeinsamen Gruppen lesen
		const library = app.findCollectionByNameOrId('library');
		const libShared = 'user.memberships_via_user.group.memberships_via_group.user ?= @request.auth.id';
		library.listRule = `user = @request.auth.id || ${libShared}`;
		library.viewRule = `user = @request.auth.id || ${libShared}`;
		app.save(library);

		// Einladungen können jetzt zu einer Gruppe gehören
		const invites = app.findCollectionByNameOrId('invites');
		invites.fields.add(new RelationField({ name: 'group', collectionId: groups.id, maxSelect: 1, cascadeDelete: true }));
		app.save(invites);
	},
	(app) => {
		const invites = app.findCollectionByNameOrId('invites');
		invites.fields.removeByName('group');
		app.save(invites);

		const library = app.findCollectionByNameOrId('library');
		library.listRule = 'user = @request.auth.id';
		library.viewRule = 'user = @request.auth.id';
		app.save(library);

		const users = app.findCollectionByNameOrId('users');
		users.listRule = 'id = @request.auth.id';
		users.viewRule = 'id = @request.auth.id';
		app.save(users);

		app.delete(app.findCollectionByNameOrId('memberships'));
		app.delete(app.findCollectionByNameOrId('groups'));
	}
);
