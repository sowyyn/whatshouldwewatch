/// <reference path="../pb_data/types.d.ts" />
// Issue #2: Anmeldung per Einladung und persönlichem Anmeldeschlüssel (siehe docs/spec.md 3.1, 4.3).

// Einladung einlösen: legt das Konto an und meldet direkt an.
// Body: { token, name, language? }  →  Auth-Antwort, meta.loginKey enthält den Anmeldeschlüssel (nur dieses eine Mal)
routerAdd('POST', '/api/wsww/invites/redeem', (e) => {
	const u = require(`${__hooks}/wsww_utils.js`);
	const body = e.requestInfo().body || {};
	const token = String(body.token || '');
	const name = String(body.name || '').trim();
	const language = body.language === 'en' ? 'en' : 'de';

	if (!token) throw new BadRequestError('invite_missing');
	if (name.length < 1 || name.length > 40) throw new BadRequestError('name_invalid');

	let user = null;
	let loginKey = '';

	$app.runInTransaction((txApp) => {
		let invite;
		try {
			invite = txApp.findFirstRecordByData('invites', 'token_hash', u.hash(token));
		} catch (_) {
			throw new BadRequestError('invite_invalid');
		}
		if (invite.getString('used_by')) throw new BadRequestError('invite_used');
		if (u.isPast(invite.getString('expires_at'))) throw new BadRequestError('invite_expired');

		const created = new Record(txApp.findCollectionByNameOrId('users'));
		// Kein E-Mail-Login: interne Platzhalter-Adresse, für niemanden sichtbar
		created.setEmail($security.randomString(24).toLowerCase() + '@users.wsww.invalid');
		created.setRandomPassword();
		created.set('name', name);
		created.set('language', language);
		created.set('services', []);
		txApp.save(created);

		loginKey = u.rotateLoginKey(txApp, created);

		invite.set('used_by', created.id);
		invite.set('used_at', new Date().toISOString());
		txApp.save(invite);

		user = created;
	});

	return $apis.recordAuthResponse(e, user, 'invite', { loginKey });
});

// Mit persönlichem Anmeldeschlüssel anmelden.  Body: { key }
routerAdd('POST', '/api/wsww/login', (e) => {
	const u = require(`${__hooks}/wsww_utils.js`);
	const key = String((e.requestInfo().body || {}).key || '');
	if (!key) throw new BadRequestError('key_missing');

	let user;
	try {
		user = $app.findFirstRecordByData('users', 'login_key_hash', u.hash(key));
	} catch (_) {
		throw new UnauthorizedError('key_invalid');
	}
	return $apis.recordAuthResponse(e, user, 'loginkey');
});

// Neue Einladung erstellen (jede angemeldete Person).  Body: { note? }  →  { token, expiresAt }
routerAdd(
	'POST',
	'/api/wsww/invites',
	(e) => {
		const u = require(`${__hooks}/wsww_utils.js`);
		const note = (e.requestInfo().body || {}).note;
		const createdBy = e.auth && e.auth.collection().name === 'users' ? e.auth.id : '';
		return e.json(200, u.createInvite($app, createdBy, note));
	},
	$apis.requireAuth('users', '_superusers')
);

// Eigenen Anmeldeschlüssel neu erzeugen (alter Link wird ungültig).  →  { key }
routerAdd(
	'POST',
	'/api/wsww/login-key/rotate',
	(e) => {
		const u = require(`${__hooks}/wsww_utils.js`);
		const user = $app.findRecordById('users', e.auth.id);
		return e.json(200, { key: u.rotateLoginKey($app, user) });
	},
	$apis.requireAuth('users')
);

// ---- Konsolenbefehle für den Admin (auf dem Server per docker exec) ----

// docker exec whatshouldwewatch /pb/pocketbase invite "für Lisa"
$app.rootCmd.addCommand(
	new Command({
		use: 'invite [notiz]',
		short: 'Erstellt eine Einladung (7 Tage gültig, einmal nutzbar) und gibt den Link aus',
		run: (cmd, args) => {
			const u = require(`${__hooks}/wsww_utils.js`);
			const { token, expiresAt } = u.createInvite($app, '', (args || []).join(' '));
			console.log(`Einladung (gültig bis ${expiresAt}):`);
			console.log(`${u.appUrl()}/einladung#token=${token}`);
		}
	})
);

// docker exec whatshouldwewatch /pb/pocketbase login-link "Lisa"
$app.rootCmd.addCommand(
	new Command({
		use: 'login-link <name>',
		short: 'Erzeugt einen neuen Anmeldelink für eine Person (der alte wird ungültig)',
		run: (cmd, args) => {
			const u = require(`${__hooks}/wsww_utils.js`);
			const name = (args || []).join(' ').trim();
			if (!name) {
				console.log('Bitte den Anzeigenamen angeben, z. B.: login-link "Lisa"');
				return;
			}
			const matches = $app.findRecordsByFilter('users', 'name = {:name}', '', 10, 0, { name });
			if (matches.length !== 1) {
				console.log(matches.length === 0 ? `Niemand mit dem Namen „${name}“ gefunden.` : `Mehrere Personen heißen „${name}“.`);
				return;
			}
			const key = u.rotateLoginKey($app, matches[0]);
			console.log(`Neuer Anmeldelink für ${name}:`);
			console.log(`${u.appUrl()}/login#key=${key}`);
		}
	})
);
