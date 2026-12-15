/// <reference path="../pb_data/types.d.ts" />
// Issue #3: TMDB-Proxy. Nur für angemeldete Personen; der TMDB-Schlüssel verlässt nie den Server.

// POST /api/wsww/tmdb/search  Body: { q, lang: de|en, page }
// POST statt GET: Suchbegriffe stehen so nicht in der Adresse und damit nicht im Server-Protokoll
routerAdd(
	'POST',
	'/api/wsww/tmdb/search',
	(e) => {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const body = e.requestInfo().body || {};
		const q = String(body.q || '').trim();
		if (q.length < 1) return e.json(200, { page: 1, totalPages: 0, results: [] });
		if (q.length > 100) throw new BadRequestError('query_too_long');
		const page = Math.max(1, Math.min(20, Number(body.page) || 1));
		return e.json(200, tmdb.search(q, String(body.lang || ''), page));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/tmdb/title/{movie|tv}/{id}?lang=de|en
routerAdd(
	'GET',
	'/api/wsww/tmdb/title/{type}/{id}',
	(e) => {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const type = e.request.pathValue('type');
		const id = Number(e.request.pathValue('id'));
		if (type !== 'movie' && type !== 'tv') throw new BadRequestError('type_invalid');
		if (!Number.isInteger(id) || id <= 0) throw new BadRequestError('id_invalid');
		return e.json(200, tmdb.title($app, type, id, e.request.url.query().get('lang')));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/tmdb/person/{id}?lang=de|en   (Issue #14)
routerAdd(
	'GET',
	'/api/wsww/tmdb/person/{id}',
	(e) => {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const id = Number(e.request.pathValue('id'));
		if (!Number.isInteger(id) || id <= 0) throw new BadRequestError('id_invalid');
		return e.json(200, tmdb.person($app, id, e.request.url.query().get('lang')));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/ratings/{movie|tv}/{id}  →  { imdb, rottenTomatoes, metacritic }  (über OMDb)
routerAdd(
	'GET',
	'/api/wsww/ratings/{type}/{id}',
	(e) => {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const type = e.request.pathValue('type');
		const id = Number(e.request.pathValue('id'));
		if (type !== 'movie' && type !== 'tv') throw new BadRequestError('type_invalid');
		if (!Number.isInteger(id) || id <= 0) throw new BadRequestError('id_invalid');
		return e.json(200, tmdb.ratings($app, type, id));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/tmdb/deck?source=known-movie|known-tv|popular-movie|popular-tv&page=1&lang=de  (Issue #5)
routerAdd(
	'GET',
	'/api/wsww/tmdb/deck',
	(e) => {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const q = e.request.url.query();
		return e.json(200, tmdb.deck(String(q.get('source') || ''), q.get('lang'), q.get('page')));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/tmdb/similar/{movie|tv}/{id}?lang=de  (Issues #5, #7)
routerAdd(
	'GET',
	'/api/wsww/tmdb/similar/{type}/{id}',
	(e) => {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const type = e.request.pathValue('type');
		const id = Number(e.request.pathValue('id'));
		if (type !== 'movie' && type !== 'tv') throw new BadRequestError('type_invalid');
		if (!Number.isInteger(id) || id <= 0) throw new BadRequestError('id_invalid');
		return e.json(200, tmdb.similar(type, id, e.request.url.query().get('lang'), $app));
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/recommendations?lang=de  →  { needMore, basedOn, results: [... , because: [Titel], score] }  (Issue #7)
routerAdd(
	'GET',
	'/api/wsww/recommendations',
	(e) => {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const q = e.request.url.query();
		return e.json(
			200,
			tmdb.recommendations($app, e.auth.id, q.get('lang'), q.get('mine') === '1', q.get('trash') === '1', {
				type: String(q.get('type') || ''),
				genre: String(q.get('genre') || ''),
				tonight: q.get('tonight') === '1'
			})
		);
	},
	$apis.requireAuth('users')
);

// GET /api/wsww/tmdb/providers?lang=de  →  [{ id, name, logo, priority }]  (Issue #6)
routerAdd(
	'GET',
	'/api/wsww/tmdb/providers',
	(e) => {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		return e.json(200, tmdb.providers(e.request.url.query().get('lang')));
	},
	$apis.requireAuth('users')
);

// Befehl: recs "Name"  – zeigt die persönlichen Empfehlungen einer Person (zur Fehlersuche, nur lesend)
$app.rootCmd.addCommand(
	new Command({
		use: 'recs <name>',
		short: 'Zeigt die Empfehlungen einer Person mit Jahr, Wertung und Quellen',
		run: (cmd, args) => {
			const tmdb = require(`${__hooks}/wsww_tmdb.js`);
			const name = (args || []).filter((a) => a !== 'trash' && a !== 'tonight' && a !== 'movie' && a !== 'tv' && a.indexOf('genre=') !== 0).join(' ').trim();
			const users = $app.findRecordsByFilter('users', 'name = {:name}', '', 2, 0, { name });
			if (users.length !== 1) {
				console.log('Person nicht eindeutig gefunden.');
				return;
			}
			const trash = (args || []).indexOf('trash') !== -1;
			const filter = {
				type: (args || []).indexOf('movie') !== -1 ? 'movie' : (args || []).indexOf('tv') !== -1 ? 'tv' : '',
				genre: ((args || []).find((a) => a.indexOf('genre=') === 0) || '').slice(6),
				tonight: (args || []).indexOf('tonight') !== -1
			};
			const res = tmdb.recommendations($app, users[0].id, 'de', false, trash, filter);
			console.log(`Quellen: ${res.basedOn}`);
			res.results.forEach((r, i) =>
				console.log(`${i + 1}\t${r.fromWatchlist ? 'WL ' : ''}${r.score}\t${r.year}\t${r.rating}\t${r.votes}\t${r.type}\t${r.title}\t<- ${r.because.join(' + ')}`)
			);
		}
	})
);

// Befehl: gsugg "Gruppe" [movie|tv] [genre]  – Vorschläge einer Gruppe anzeigen (zur Fehlersuche, nur lesend)
$app.rootCmd.addCommand(
	new Command({
		use: 'gsugg <gruppe> [movie|tv] [genre]',
		short: 'Zeigt die Vorschläge einer Gruppe, optional nur Filme/Serien und ein Genre',
		run: (cmd, args) => {
			const groups = require(`${__hooks}/wsww_groups.js`);
			const a = args || [];
			const found = $app.findRecordsByFilter('groups', 'name = {:n}', '', 2, 0, { n: a[0] || '' });
			if (found.length !== 1) {
				console.log('Gruppe nicht eindeutig gefunden.');
				return;
			}
			const g = found[0];
			const res = groups.suggestions($app, g.id, g.getString('owner') || '', 'de', {
				type: a.indexOf('movie') !== -1 ? 'movie' : a.indexOf('tv') !== -1 ? 'tv' : '',
				genre: a.slice(1).filter((x) => x !== 'movie' && x !== 'tv')[0] || ''
			});
			res.results.forEach((r, i) => console.log(`${i + 1}\t${r.score}\t${r.type}\t${r.title}\t${(r.genres || []).join(',')}`));
		}
	})
);
