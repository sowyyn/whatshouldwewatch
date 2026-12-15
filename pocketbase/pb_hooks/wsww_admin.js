// Admin-Bereich (nur Konten mit users.admin). Geladen per require(`${__hooks}/wsww_admin.js`).

function count(app, collection, filter, params) {
	return app.countRecords(collection, $dbx.exp(filter || '1=1', params || {}));
}

// Bereiche der App, erkannt an der aufgerufenen Server-Adresse (aus dem 5-Tage-Protokoll, ohne Personenbezug)
const AREAS = [
	['/api/wsww/tmdb/deck', 'swipe'],
	['/api/wsww/tmdb/similar', 'swipe'],
	['/api/wsww/recommendations', 'recs'],
	['/api/wsww/lists', 'lists'],
	['/api/wsww/collections', 'lists'],
	['/api/wsww/tmdb/search', 'search'],
	['/api/wsww/tmdb/title', 'titles'],
	['/api/wsww/ratings', 'titles'],
	['/api/wsww/tmdb/person', 'people'],
	['/api/wsww/groups', 'groups'],
	['/api/wsww/polls', 'polls'],
	['/api/collections/library', 'library']
];

/** Anfragen angemeldeter Personen aus dem Protokoll, gezählt je Tag und Adresse (ohne Parameter, ohne Person) */
function logCounts(app, where) {
	const rows = arrayOf(new DynamicModel({ day: '', path: '', n: 0 }));
	app
		.auxDB()
		.newQuery(
			"SELECT substr(created, 1, 10) AS day, substr(json_extract(data,'$.url'), 1, instr(json_extract(data,'$.url') || '?', '?') - 1) AS path, count(*) AS n " +
				"FROM _logs WHERE json_extract(data,'$.auth') = 'users' AND " +
				where +
				' GROUP BY day, path'
		)
		.all(rows);
	return rows;
}

/** Adresse → Zähl-Schlüssel: Bereich („area:swipe“) bzw. Liste („list:studio-disney“) */
function keysFor(path) {
	const out = [];
	const hit = AREAS.filter((a) => path.indexOf(a[0]) === 0)[0];
	if (hit) out.push('area:' + hit[1]);
	const m = /^\/api\/wsww\/lists\/([a-z0-9-]+)$/.exec(path);
	if (m) out.push('list:' + m[1]);
	return out;
}

/** Montag der Woche als YYYY-MM-DD */
function weekOf(pbDate) {
	const d = new Date(String(pbDate).replace(' ', 'T'));
	const day = (d.getUTCDay() + 6) % 7;
	d.setUTCDate(d.getUTCDate() - day);
	return d.toISOString().slice(0, 10);
}

module.exports = {
	/**
	 * Abgeschlossene Tage aus dem Protokoll in Tageszahlen (usage_daily) übernehmen, bevor das
	 * Protokoll sie nach 5 Tagen löscht. Schon übernommene Tage bleiben unverändert.
	 */
	aggregateUsage(app) {
		const today = new Date().toISOString().slice(0, 10);
		const done = {};
		app.findRecordsByFilter('usage_daily', "id != ''", '', 0, 0).forEach((r) => (done[r.getString('day')] = true));
		const sums = {};
		logCounts(app, "substr(created, 1, 10) < '" + today + "'").forEach((row) => {
			if (done[row.day]) return;
			keysFor(String(row.path || '')).forEach((k) => {
				const id = row.day + '|' + k;
				sums[id] = (sums[id] || 0) + row.n;
			});
		});
		const col = app.findCollectionByNameOrId('usage_daily');
		let days = {};
		Object.keys(sums).forEach((id) => {
			const parts = id.split('|');
			const r = new Record(col);
			r.set('day', parts[0]);
			r.set('key', parts[1]);
			r.set('n', sums[id]);
			app.save(r);
			days[parts[0]] = true;
		});
		return Object.keys(days).sort();
	},

	/**
	 * Anonyme Nutzungsstatistik: nur Summen, keine Namen. Alles aus vorhandenen Daten
	 * (Bibliothek, Abstimmungen) und dem PocketBase-Protokoll der letzten Tage (ohne Personenbezug).
	 */
	stats(app) {
		const WEEKS = 8;
		const weeks = [];
		const start = new Date();
		for (let i = WEEKS - 1; i >= 0; i--) {
			const d = new Date(start.getTime() - i * 7 * 86400000);
			weeks.push(weekOf(d.toISOString()));
		}
		const perWeek = {};
		weeks.forEach((w) => (perWeek[w] = { week: w, added: 0, rated: 0, active: {} }));

		const lib = app.findRecordsByFilter('library', "id != ''", '', 0, 0);
		const titles = {};
		const genres = {};
		lib.forEach((r) => {
			const created = weekOf(r.getString('created'));
			const updated = weekOf(r.getString('updated'));
			if (perWeek[created]) {
				perWeek[created].added++;
				perWeek[created].active[r.getString('user')] = true;
			}
			if (perWeek[updated]) {
				perWeek[updated].active[r.getString('user')] = true;
				if (r.getString('status') === 'seen' && r.getInt('rating')) perWeek[updated].rated++;
			}
			const key = r.getString('media_type') + r.getInt('tmdb_id');
			if (!titles[key]) titles[key] = { title: r.getString('title'), type: r.getString('media_type'), seen: 0, watchlist: 0, ratings: [] };
			const t = titles[key];
			if (r.getString('status') === 'seen') {
				t.seen++;
				if (r.getInt('rating')) t.ratings.push(r.getInt('rating'));
				try {
					(JSON.parse(r.getString('genres') || '[]') || []).forEach((g) => (genres[g] = (genres[g] || 0) + 1));
				} catch (_) {}
			} else if (r.getString('status') === 'watchlist') t.watchlist++;
		});
		app.findRecordsByFilter('polls', "id != ''", '', 0, 0).forEach((p) => {
			const w = weekOf(p.getString('created'));
			if (perWeek[w]) perWeek[w].active[p.getString('created_by')] = true;
		});

		const avg = (list) => (list.length ? Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10 : null);
		const allTitles = Object.keys(titles).map((k) => titles[k]);
		// Titel nur zeigen, wenn mindestens zwei Personen beteiligt sind: einzelne Einträge verraten sonst, wer was schaut
		const topSeen = allTitles
			.filter((t) => t.seen >= 2)
			.sort((a, b) => b.seen - a.seen || (avg(b.ratings) || 0) - (avg(a.ratings) || 0))
			.slice(0, 10)
			.map((t) => ({ title: t.title, type: t.type, n: t.seen, avg: t.ratings.length >= 2 ? avg(t.ratings) : null }));
		const topWatchlist = allTitles
			.filter((t) => t.watchlist >= 2)
			.sort((a, b) => b.watchlist - a.watchlist)
			.slice(0, 10)
			.map((t) => ({ title: t.title, type: t.type, n: t.watchlist }));

		// Bereiche und Listen: gespeicherte Tageszahlen plus der laufende Tag aus dem Protokoll
		const areas = {};
		const lists = {};
		let since = null;
		const add = (k, n) => {
			if (k.indexOf('area:') === 0) areas[k.slice(5)] = (areas[k.slice(5)] || 0) + n;
			else if (k.indexOf('list:') === 0) lists[k.slice(5)] = (lists[k.slice(5)] || 0) + n;
		};
		try {
			this.aggregateUsage(app);
			app.findRecordsByFilter('usage_daily', "id != ''", 'day', 0, 0).forEach((r) => {
				add(r.getString('key'), r.getInt('n'));
				if (!since || r.getString('day') < since) since = r.getString('day');
			});
			const today = new Date().toISOString().slice(0, 10);
			logCounts(app, "substr(created, 1, 10) >= '" + today + "'").forEach((row) => {
				keysFor(String(row.path || '')).forEach((k) => add(k, row.n));
				if (!since) since = today;
			});
		} catch (err) {
			console.log('wsww stats usage', err);
		}
		let listNames = {};
		try {
			const overview = require(`${__hooks}/wsww_lists.js`).overview('de');
			overview.groups.forEach((g) => g.lists.forEach((l) => (listNames[l.key] = l.title)));
		} catch (_) {}

		return {
			totals: {
				users: count(app, 'users'),
				groups: count(app, 'groups'),
				seen: count(app, 'library', "status = 'seen'"),
				rated: count(app, 'library', "status = 'seen' AND rating > 0"),
				watchlist: count(app, 'library', "status = 'watchlist'"),
				polls: count(app, 'polls'),
				watched: count(app, 'watch_events')
			},
			weeks: weeks.map((w) => ({ week: w, added: perWeek[w].added, rated: perWeek[w].rated, active: Object.keys(perWeek[w].active).length })),
			areas: Object.keys(areas)
				.map((k) => ({ key: k, n: areas[k] }))
				.sort((a, b) => b.n - a.n),
			lists: Object.keys(lists)
				.map((k) => ({ key: k, title: listNames[k] || k, n: lists[k] }))
				.sort((a, b) => b.n - a.n)
				.slice(0, 8),
			logsSince: since,
			topSeen,
			topWatchlist,
			genres: Object.keys(genres)
				.map((g) => ({ key: g, n: genres[g] }))
				.sort((a, b) => b.n - a.n)
		};
	},

	requireAdmin(e) {
		if (!e.auth || e.auth.collection().name !== 'users' || !e.auth.getBool('admin')) {
			throw new ForbiddenError('not_admin');
		}
	},

	overview(app) {
		const users = app.findRecordsByFilter('users', '', 'name', 1000, 0);
		const now = new Date().toISOString().replace('T', ' ');
		const invites = app.findRecordsByFilter(
			'invites',
			'used_at = "" && expires_at > {:now}',
			'-created',
			200,
			0,
			{ now }
		);
		const nameOf = (id) => {
			const u = users.filter((x) => x.id === id)[0];
			return u ? u.getString('name') : '';
		};
		return {
			stats: {
				users: users.length,
				groups: count(app, 'groups'),
				library: count(app, 'library'),
				polls: count(app, 'polls')
			},
			users: users.map((u) => ({
				id: u.id,
				name: u.getString('name'),
				admin: u.getBool('admin'),
				created: u.getString('created'),
				seen: count(app, 'library', "user = {:u} AND status = 'seen'", { u: u.id }),
				watchlist: count(app, 'library', "user = {:u} AND status = 'watchlist'", { u: u.id }),
				groups: count(app, 'memberships', 'user = {:u}', { u: u.id })
			})),
			invites: invites.map((i) => {
				let group = '';
				if (i.getString('group')) {
					try {
						group = app.findRecordById('groups', i.getString('group')).getString('name');
					} catch (_) {}
				}
				return {
					id: i.id,
					note: i.getString('note'),
					created: i.getString('created'),
					expiresAt: i.getString('expires_at'),
					by: nameOf(i.getString('created_by')),
					group
				};
			})
		};
	},

	/**
	 * Person entfernen. Ihre Gruppen gehen an ein anderes Mitglied (sonst wird die Gruppe gelöscht),
	 * von ihr gestartete Abstimmungen an die neue Gruppenleitung. Bibliothek und Stimmen werden mitgelöscht.
	 */
	removeUser(app, userId) {
		app.runInTransaction((tx) => {
			const user = tx.findRecordById('users', userId);
			tx.findRecordsByFilter('groups', 'owner = {:u}', '', 500, 0, { u: userId }).forEach((g) => {
				const others = tx.findRecordsByFilter('memberships', 'group = {:g} && user != {:u}', 'created', 1, 0, {
					g: g.id,
					u: userId
				});
				if (others.length) {
					g.set('owner', others[0].getString('user'));
					tx.save(g);
				} else {
					tx.delete(g);
				}
			});
			tx.findRecordsByFilter('polls', 'created_by = {:u}', '', 1000, 0, { u: userId }).forEach((p) => {
				try {
					const g = tx.findRecordById('groups', p.getString('group'));
					p.set('created_by', g.getString('owner'));
					tx.save(p);
				} catch (_) {
					/* Gruppe schon gelöscht: Abstimmung ist mit weg */
				}
			});
			tx.delete(user);
		});
	}
};
