/// <reference path="../pb_data/types.d.ts" />
// Schutz für den öffentlichen Betrieb:
// 1. Der PocketBase-Adminbereich (/_/ und alles rund um Superuser) ist nur aus dem Heimnetz bzw. Tailnet
//    erreichbar, nicht über die öffentliche Adresse (wsww_utils.js fromInside). Drei Ebenen:
//    a) dieser Router-Filter (Pfade, auch Collection-ID und andere Schreibweisen),
//    b) Hooks direkt an den Superuser-Anmeldungen (greifen unabhängig vom Pfad),
//    c) PocketBase-Einstellung superuserIPs (Befehl secure-admin) für angemeldete Superuser-Anfragen.
// 2. Sicherheits-Header für die App (Content-Security-Policy, Referrer-Policy).
// Achtung: Hook-Funktionen sehen nichts außerhalb ihres eigenen Körpers – Helfer nur per require().

routerUse((e) => {
	const u = require(`${__hooks}/wsww_utils.js`);
	const path = e.request.url.path || '';
	// Adminoberfläche und alles, was die Superuser-Collection betrifft – auch über ihre interne ID
	// (pbc_…) oder in anderer Groß-/Kleinschreibung, denn PocketBase akzeptiert beides
	let admin = path === '/_' || path.indexOf('/_/') === 0;
	const m = /^\/api\/collections\/([^/]+)/.exec(path);
	if (!admin && m) {
		if (m[1].toLowerCase() === '_superusers') admin = true;
		else {
			try {
				admin = $app.findCachedCollectionByNameOrId(m[1]).name === '_superusers';
			} catch (_) {}
		}
	}

	if (admin) {
		if (!u.fromInside(e)) return e.json(404, { status: 404, message: 'Not found.', data: {} });
		return e.next();
	}

	if (path.indexOf('/api/') !== 0) {
		const h = e.response.header();
		h.set(
			'Content-Security-Policy',
			[
				"default-src 'self'",
				// SvelteKit startet die App mit einem kleinen eingebetteten Skript
				"script-src 'self' 'unsafe-inline'",
				"style-src 'self' 'unsafe-inline'",
				"img-src 'self' data: https://image.tmdb.org",
				"font-src 'self'",
				"connect-src 'self'",
				"manifest-src 'self'",
				"worker-src 'self'",
				"object-src 'none'",
				"base-uri 'self'",
				"form-action 'self'",
				"frame-ancestors 'none'"
			].join('; ')
		);
		// nur die Adresse der App, nie Pfad oder Suchbegriffe (auch nicht im eigenen Server-Protokoll)
		h.set('Referrer-Policy', 'strict-origin');
		h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
		// Zwischenspeichern: Dateien mit Hash im Namen (/_app/immutable/) dürfen ewig bleiben; alles andere
		// (index.html, Service Worker, Icons) immer neu prüfen – sonst zeigt ein Browser nach einem Update noch
		// stundenlang die alte App (ohne Angabe raten Browser die Haltbarkeit selbst)
		h.set('Cache-Control', path.indexOf('/_app/immutable/') === 0 ? 'public, max-age=31536000, immutable' : 'no-cache');
	}
	return e.next();
});

// b) Superuser-Anmeldung, Passwort-Reset und Einmalcodes nur von innen
onRecordAuthWithPasswordRequest((e) => {
	if (!require(`${__hooks}/wsww_utils.js`).fromInside(e)) throw new NotFoundError();
	e.next();
}, '_superusers');
onRecordAuthWithOTPRequest((e) => {
	if (!require(`${__hooks}/wsww_utils.js`).fromInside(e)) throw new NotFoundError();
	e.next();
}, '_superusers');
onRecordRequestOTPRequest((e) => {
	if (!require(`${__hooks}/wsww_utils.js`).fromInside(e)) throw new NotFoundError();
	e.next();
}, '_superusers');
onRecordRequestPasswordResetRequest((e) => {
	if (!require(`${__hooks}/wsww_utils.js`).fromInside(e)) throw new NotFoundError();
	e.next();
}, '_superusers');
onRecordConfirmPasswordResetRequest((e) => {
	if (!require(`${__hooks}/wsww_utils.js`).fromInside(e)) throw new NotFoundError();
	e.next();
}, '_superusers');
onRecordAuthRefreshRequest((e) => {
	if (!require(`${__hooks}/wsww_utils.js`).fromInside(e)) throw new NotFoundError();
	e.next();
}, '_superusers');
onRecordAuthRequest((e) => {
	if (!require(`${__hooks}/wsww_utils.js`).fromInside(e)) throw new NotFoundError();
	e.next();
}, '_superusers');

// c) Befehl: secure-admin  – PocketBase-Einstellungen für den öffentlichen Betrieb setzen (einmalig, danach Neustart)
//    - superuserIPs: angemeldete Superuser-Anfragen nur aus Heimnetz und Tailnet
//    - Rate-Limits nur für Anmelde- und Einladungs-Endpunkte (hinter Funnel teilen sich alle eine IP,
//      deshalb keine allgemeinen Limits, die normales Wischen ausbremsen könnten)
$app.rootCmd.addCommand(
	new Command({
		use: 'secure-admin',
		short: 'Setzt superuserIPs und Rate-Limits für Anmeldung und Einladungen (danach Container neu starten)',
		run: () => {
			const s = $app.settings();
			unmarshal(
				{
					superuserIPs: ['192.168.0.0/16', '100.64.0.0/10', 'fd7a:115c:a1e0::/48'],
					rateLimits: {
						enabled: true,
						excludedIPs: [],
						rules: [
							{ label: '*:auth', audience: '', duration: 10, maxRequests: 5 },
							{ label: 'POST /api/wsww/login', audience: '', duration: 60, maxRequests: 20 },
							{ label: 'POST /api/wsww/invites/redeem', audience: '', duration: 60, maxRequests: 10 },
							{ label: 'POST /api/wsww/invites/info', audience: '', duration: 60, maxRequests: 30 },
							{ label: '/api/batch', audience: '', duration: 1, maxRequests: 3 }
						]
					}
				},
				s
			);
			$app.save(s);
			const now = $app.settings();
			console.log('superuserIPs:', JSON.stringify(now.superuserIPs));
			console.log('rateLimits:', JSON.stringify(now.rateLimits));
		}
	})
);
