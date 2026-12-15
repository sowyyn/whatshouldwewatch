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
		const invite = u.findValidInvite(txApp, token);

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

		// Gruppen-Einladung: direkt Mitglied werden
		if (invite.getString('group')) u.addMember(txApp, invite.getString('group'), created.id);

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

// Neue Einladung erstellen (jede angemeldete Person).  Body: { note?, group? }  →  { token, expiresAt }
// Mit group: nur Mitglieder dieser Gruppe dürfen einladen.
routerAdd(
	'POST',
	'/api/wsww/invites',
	(e) => {
		const u = require(`${__hooks}/wsww_utils.js`);
		const body = e.requestInfo().body || {};
		const isUser = e.auth && e.auth.collection().name === 'users';
		const groupId = String(body.group || '');
		if (groupId && isUser && !u.isMember($app, groupId, e.auth.id)) throw new ForbiddenError('not_a_member');
		return e.json(200, u.createInvite($app, isUser ? e.auth.id : '', body.note, groupId));
	},
	$apis.requireAuth('users', '_superusers')
);

// Infos zu einer Einladung für die Einladungsseite (ohne Anmeldung).  POST { token }
// →  { valid, reason?, group?: { id, name }, inviter? }
// POST statt GET: das Token steht so nicht in der Adresse und damit nicht im Server-Protokoll
routerAdd('POST', '/api/wsww/invites/info', (e) => {
	const u = require(`${__hooks}/wsww_utils.js`);
	const token = String((e.requestInfo().body || {}).token || '');
	if (!token) return e.json(200, { valid: false, reason: 'invite_missing' });
	let invite;
	try {
		invite = u.findValidInvite($app, token);
	} catch (err) {
		return e.json(200, { valid: false, reason: String(err.message || 'invite_invalid').replace(/\.$/, '').toLowerCase() });
	}
	const out = { valid: true };
	if (invite.getString('group')) {
		try {
			const g = $app.findRecordById('groups', invite.getString('group'));
			out.group = { id: g.id, name: g.getString('name') };
		} catch (_) {}
	}
	if (invite.getString('created_by')) {
		try {
			out.inviter = $app.findRecordById('users', invite.getString('created_by')).getString('name');
		} catch (_) {}
	}
	return e.json(200, out);
});

// Mit bestehendem Konto einer Gruppe beitreten.  Body: { token }  →  { group: { id, name } }
routerAdd(
	'POST',
	'/api/wsww/invites/join',
	(e) => {
		const u = require(`${__hooks}/wsww_utils.js`);
		const token = String((e.requestInfo().body || {}).token || '');
		if (!token) throw new BadRequestError('invite_missing');
		let group = null;
		$app.runInTransaction((txApp) => {
			const invite = u.findValidInvite(txApp, token);
			const groupId = invite.getString('group');
			if (!groupId) throw new BadRequestError('invite_no_group');
			u.addMember(txApp, groupId, e.auth.id);
			invite.set('used_by', e.auth.id);
			invite.set('used_at', new Date().toISOString());
			txApp.save(invite);
			const g = txApp.findRecordById('groups', groupId);
			group = { id: g.id, name: g.getString('name') };
		});
		return e.json(200, { group });
	},
	$apis.requireAuth('users')
);

// Gruppe anlegen (Ersteller/in wird Mitglied).  Body: { name }  →  Gruppe
routerAdd(
	'POST',
	'/api/wsww/groups',
	(e) => {
		const u = require(`${__hooks}/wsww_utils.js`);
		const name = String((e.requestInfo().body || {}).name || '').trim();
		if (name.length < 1 || name.length > 60) throw new BadRequestError('group_name_invalid');
		let created = null;
		$app.runInTransaction((txApp) => {
			const g = new Record(txApp.findCollectionByNameOrId('groups'));
			g.set('name', name);
			g.set('owner', e.auth.id);
			txApp.save(g);
			u.addMember(txApp, g.id, e.auth.id);
			created = g;
		});
		return e.json(200, created);
	},
	$apis.requireAuth('users')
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

// GET /api/wsww/groups/{id}/suggestions?lang=de&unseen=1&services=1  (Issue #9)
routerAdd(
	'GET',
	'/api/wsww/groups/{id}/suggestions',
	(e) => {
		const groups = require(`${__hooks}/wsww_groups.js`);
		const q = e.request.url.query();
		return e.json(
			200,
			groups.suggestions($app, e.request.pathValue('id'), e.auth.id, q.get('lang'), {
				unseen: q.get('unseen') === '1',
				services: q.get('services') === '1',
				type: String(q.get('type') || ''),
				genre: String(q.get('genre') || '')
			})
		);
	},
	$apis.requireAuth('users')
);

// Wer eine Gruppe verlässt oder entfernt wird: seine offenen Einladungen in diese Gruppe verfallen
onRecordAfterDeleteSuccess((e) => {
	try {
		const invites = e.app.findRecordsByFilter('invites', "group = {:g} && created_by = {:u} && used_by = ''", '', 0, 0, {
			g: e.record.getString('group'),
			u: e.record.getString('user')
		});
		invites.forEach((i) => e.app.delete(i));
	} catch (err) {
		console.log('wsww invites cleanup', err);
	}
	e.next();
}, 'memberships');
