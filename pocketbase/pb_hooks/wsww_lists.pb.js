/// <reference path="../pb_data/types.d.ts" />
// Listen zum Durchscrollen (Studios, Top 100 nach Genre, Filmreihen, Themen, Sender)

// GET /api/wsww/lists?lang=de  →  { groups: [{ key, title, lists: [{ key, title, type, sorts }] }] }
routerAdd(
	'GET',
	'/api/wsww/lists',
	(e) => {
		const lists = require(`${__hooks}/wsww_lists.js`);
		return e.json(200, lists.overview(e.request.url.query().get('lang')));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/lists/{key}?page=1&sort=known|best|new&lang=de  →  { key, title, type, page, totalPages, results }
routerAdd(
	'GET',
	'/api/wsww/lists/{key}',
	(e) => {
		const lists = require(`${__hooks}/wsww_lists.js`);
		const key = e.request.pathValue('key');
		if (!/^[a-z0-9-]{1,60}$/.test(key)) throw new BadRequestError('list_invalid');
		const q = e.request.url.query();
		return e.json(200, lists.page(key, q.get('lang'), q.get('page'), String(q.get('sort') || '')));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/collections?q=…&lang=de  →  { results: [{ key, title, poster }] }
routerAdd(
	'GET',
	'/api/wsww/collections',
	(e) => {
		const lists = require(`${__hooks}/wsww_lists.js`);
		const q = String(e.request.url.query().get('q') || '').trim();
		if (!q) return e.json(200, { results: [] });
		if (q.length > 100) throw new BadRequestError('query_too_long');
		return e.json(200, lists.searchCollections(q, e.request.url.query().get('lang')));
	},
	$apis.requireAuth('users')
);

// Befehl: lists-check  – lädt jede Liste einmal und zeigt Anzahl und die ersten Titel (zur Prüfung der IDs)
$app.rootCmd.addCommand(
	new Command({
		use: 'lists-check',
		short: 'Prüft alle Listen gegen TMDB',
		run: () => {
			const lists = require(`${__hooks}/wsww_lists.js`);
			lists.keys().forEach((key) => {
				try {
					const r = lists.page(key, 'de', 1, '');
					const first = r.results.slice(0, 3).map((x) => `${x.title} (${x.year})`).join(' | ');
					console.log(`${r.results.length < 5 ? 'WENIG' : 'ok'}\t${key}\t${r.title}\t${r.totalPages}S\t${first}`);
				} catch (err) {
					console.log(`FEHLER\t${key}\t${err}`);
				}
			});
		}
	})
);
