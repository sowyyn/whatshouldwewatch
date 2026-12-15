/// <reference path="../pb_data/types.d.ts" />
// Admin-Bereich in der App: Übersicht, Anmeldelinks erneuern, Personen entfernen, Einladungen zurückziehen.

// GET /api/wsww/admin  →  { stats, users, invites }
routerAdd(
	'GET',
	'/api/wsww/admin',
	(e) => {
		const admin = require(`${__hooks}/wsww_admin.js`);
		admin.requireAdmin(e);
		return e.json(200, admin.overview($app));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/admin/stats  →  anonyme Nutzungsstatistik (nur Summen)
routerAdd(
	'GET',
	'/api/wsww/admin/stats',
	(e) => {
		const admin = require(`${__hooks}/wsww_admin.js`);
		admin.requireAdmin(e);
		return e.json(200, admin.stats($app));
	},
	$apis.requireAuth('users')
);

// POST /api/wsww/admin/users/{id}/login-key  →  { key }  (der alte Link wird ungültig)
routerAdd(
	'POST',
	'/api/wsww/admin/users/{id}/login-key',
	(e) => {
		const admin = require(`${__hooks}/wsww_admin.js`);
		const u = require(`${__hooks}/wsww_utils.js`);
		admin.requireAdmin(e);
		const id = e.request.pathValue('id');
		if (id === e.auth.id) throw new BadRequestError('admin_self');
		const user = $app.findRecordById('users', id);
		return e.json(200, { key: u.rotateLoginKey($app, user) });
	},
	$apis.requireAuth('users')
);

// DELETE /api/wsww/admin/users/{id}
routerAdd(
	'DELETE',
	'/api/wsww/admin/users/{id}',
	(e) => {
		const admin = require(`${__hooks}/wsww_admin.js`);
		admin.requireAdmin(e);
		const id = e.request.pathValue('id');
		if (id === e.auth.id) throw new BadRequestError('admin_self');
		admin.removeUser($app, id);
		return e.noContent(204);
	},
	$apis.requireAuth('users')
);

// DELETE /api/wsww/admin/invites/{id}  – Einladung zurückziehen
routerAdd(
	'DELETE',
	'/api/wsww/admin/invites/{id}',
	(e) => {
		const admin = require(`${__hooks}/wsww_admin.js`);
		admin.requireAdmin(e);
		$app.delete($app.findRecordById('invites', e.request.pathValue('id')));
		return e.noContent(204);
	},
	$apis.requireAuth('users')
);

// Befehl: make-admin "Name"  – macht ein Konto zum Admin (zurücknehmen: im PocketBase-Dashboard)
$app.rootCmd.addCommand(
	new Command({
		use: 'make-admin <name>',
		short: 'Gibt einem Konto Admin-Rechte in der App',
		run: (cmd, args) => {
			const name = (args || []).join(' ').trim();
			const matches = $app.findRecordsByFilter('users', 'name = {:name}', '', 10, 0, { name });
			if (matches.length !== 1) {
				console.log(matches.length === 0 ? `Niemand mit dem Namen „${name}“ gefunden.` : `Mehrere Personen heißen „${name}“.`);
				return;
			}
			matches[0].set('admin', true);
			$app.save(matches[0]);
			console.log(`${name} ist jetzt Admin.`);
		}
	})
);

// Befehl: stats  – die anonyme Nutzungsstatistik als JSON (wie im Admin-Bereich)
$app.rootCmd.addCommand(
	new Command({
		use: 'stats',
		short: 'Zeigt die anonyme Nutzungsstatistik',
		run: () => {
			const admin = require(`${__hooks}/wsww_admin.js`);
			console.log(JSON.stringify(admin.stats($app), null, 1));
		}
	})
);

// Jede Nacht: abgeschlossene Tage aus dem 5-Tage-Protokoll als anonyme Tageszahlen sichern
cronAdd('wsww_usage_daily', '20 0 * * *', () => {
	const admin = require(`${__hooks}/wsww_admin.js`);
	try {
		admin.aggregateUsage($app);
	} catch (err) {
		console.log('wsww_usage_daily', err);
	}
});
