/// <reference path="../pb_data/types.d.ts" />
// Schutz für den öffentlichen Betrieb:
// 1. Der PocketBase-Adminbereich (/_/ und die Superuser-Anmeldung) ist nur aus dem Heimnetz bzw. Tailnet
//    erreichbar, nicht über die öffentliche Adresse. Hinter Tailscale Funnel kommen Anfragen über das
//    Docker-Netz (172.x) und mit einem *.ts.net-Host an; Anfragen aus dem Heimnetz behalten ihre 192.168.x-Adresse.
// 2. Sicherheits-Header für die App (Content-Security-Policy, Referrer-Policy).

routerUse((e) => {
	const path = e.request.url.path || '';
	const admin = path === '/_' || path.indexOf('/_/') === 0 || path.indexOf('/api/collections/_superusers') === 0;

	if (admin) {
		const ip = String(e.remoteIP() || '');
		const host = String(e.request.host || '').toLowerCase();
		const lan = /^192\.168\./.test(ip) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip); // Heimnetz, Tailnet
		const viaFunnel = /\.ts\.net(:\d+)?$/.test(host);
		if (!lan || viaFunnel) return e.json(404, { status: 404, message: 'Not found.', data: {} });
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
	}
	return e.next();
});
