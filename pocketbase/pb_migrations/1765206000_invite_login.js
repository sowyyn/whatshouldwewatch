/// <reference path="../pb_data/types.d.ts" />
// Issue #2: Anmeldung per Einladung, ohne Passwort und ohne E-Mail.
// - users: Sprache, Streamingdienste, Hash des persönlichen Anmeldeschlüssels
// - invites: einmal gültige Einladungen (nur über eigene Endpunkte, siehe pb_hooks/wsww_auth.pb.js)

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');

		users.fields.add(new SelectField({ name: 'language', values: ['de', 'en'], maxSelect: 1 }));
		users.fields.add(new JSONField({ name: 'services', maxSize: 10000 }));
		users.fields.add(new TextField({ name: 'login_key_hash', hidden: true }));
		users.addIndex('idx_users_login_key_hash', true, 'login_key_hash', "login_key_hash != ''");

		// Keine Selbstregistrierung und kein Passwort-Login: Zugang nur über Einladung bzw. Anmeldeschlüssel
		users.createRule = null;
		users.passwordAuth.enabled = false;
		// Eigene Daten ändern ja, aber nie E-Mail oder Schlüssel direkt
		users.updateRule =
			'id = @request.auth.id && @request.body.email:isset = false && @request.body.login_key_hash:isset = false && @request.body.password:isset = false';
		// Sitzung 30 Tage gültig; die App erneuert sie bei jedem Start
		users.authToken.duration = 60 * 60 * 24 * 30;
		app.save(users);

		const invites = new Collection({
			type: 'base',
			name: 'invites',
			// Kein direkter API-Zugriff: Anlegen und Einlösen nur über die eigenen Endpunkte
			listRule: null,
			viewRule: null,
			createRule: null,
			updateRule: null,
			deleteRule: null,
			fields: [
				{ type: 'text', name: 'token_hash', required: true, hidden: true },
				{ type: 'relation', name: 'created_by', collectionId: users.id, maxSelect: 1 },
				{ type: 'text', name: 'note', max: 80 },
				{ type: 'date', name: 'expires_at', required: true },
				{ type: 'relation', name: 'used_by', collectionId: users.id, maxSelect: 1 },
				{ type: 'date', name: 'used_at' },
				{ type: 'autodate', name: 'created', onCreate: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_invites_token_hash ON invites (token_hash)']
		});
		app.save(invites);
	},
	(app) => {
		const invites = app.findCollectionByNameOrId('invites');
		app.delete(invites);

		const users = app.findCollectionByNameOrId('users');
		users.removeIndex('idx_users_login_key_hash');
		for (const name of ['language', 'services', 'login_key_hash']) users.fields.removeByName(name);
		users.createRule = '';
		users.passwordAuth.enabled = true;
		users.updateRule = 'id = @request.auth.id';
		users.authToken.duration = 604800;
		app.save(users);
	}
);
