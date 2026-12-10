// Vorschläge für eine Gruppe (Issue #9, Spec 3.6). Geladen per require(`${__hooks}/wsww_groups.js`).
//
// Quellen: Watchlists der Mitglieder, direkte Vorschläge, Empfehlungen aus den guten Bewertungen.
// Sortierung: Überschneidungen nach oben, schon Gesehenes und „kein Interesse“ nach unten.

const REC_SOURCES_PER_MEMBER = 5;

module.exports = {
	suggestions(app, groupId, userId, language, opts) {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const u = require(`${__hooks}/wsww_utils.js`);
		if (!u.isMember(app, groupId, userId)) throw new ForbiddenError('not_a_member');

		const memberships = app.findRecordsByFilter('memberships', 'group = {:g}', 'created', 200, 0, { g: groupId });
		const members = {};
		const services = {};
		memberships.forEach((m) => {
			const user = app.findRecordById('users', m.getString('user'));
			members[user.id] = user.getString('name');
			let s = [];
			try {
				s = JSON.parse(user.getString('services') || '[]') || [];
			} catch (_) {}
			// services ist von der Person selbst schreibbar: nur Listen von Zahlen gelten
			if (!Array.isArray(s)) s = [];
			s.forEach((id) => typeof id === 'number' && (services[id] = true));
		});
		const memberIds = Object.keys(members);
		const count = memberIds.length;

		const pool = {};
		const entry = (type, id, meta) => {
			const key = type + id;
			if (!pool[key]) {
				pool[key] = {
					id,
					type,
					title: '',
					poster: null,
					year: null,
					watchlist: [],
					seen: [],
					notInterested: [],
					suggestedBy: [],
					because: [],
					genres: null,
					recPoints: 0
				};
			}
			const e = pool[key];
			if (meta) {
				if (!e.title && meta.title) e.title = meta.title;
				if (!e.poster && meta.poster) e.poster = meta.poster;
				if (!e.year && meta.year) e.year = meta.year;
				if (!e.genres && Array.isArray(meta.genres) && meta.genres.length) e.genres = meta.genres;
			}
			return e;
		};

		// 1. Bibliotheken aller Mitglieder
		const liked = [];
		memberIds.forEach((mid) => {
			// Top 10 der Mitglieder zählen wie eine 10 von 10 (je Liste die ersten 5)
			const user = app.findRecordById('users', mid);
			['top_movie', 'top_tv'].forEach((field) => {
				let list = [];
				try {
					list = JSON.parse(user.getString(field) || '[]') || [];
				} catch (_) {}
				if (!Array.isArray(list)) return;
				list
					.filter((t) => t && (t.type === 'movie' || t.type === 'tv') && Number(t.id) > 0)
					.slice(0, 5)
					.forEach((t) => liked.push({ type: t.type, id: Number(t.id), weight: 2, title: String(t.title || '') }));
			});
			const rows = app.findRecordsByFilter('library', 'user = {:u}', '-rating,-updated', 5000, 0, { u: mid });
			rows.forEach((r) => {
				const type = r.getString('media_type');
				const id = r.getInt('tmdb_id');
				let genres = null;
				try {
					genres = JSON.parse(r.getString('genres') || 'null');
				} catch (_) {}
				const e = entry(type, id, { title: r.getString('title'), poster: r.getString('poster'), year: r.getInt('year'), genres });
				const status = r.getString('status');
				const person = { id: mid, name: members[mid] };
				if (status === 'watchlist') e.watchlist.push(person);
				else if (status === 'not_interested') e.notInterested.push(person);
				else if (status === 'seen') e.seen.push(Object.assign({ rating: r.getInt('rating') || null }, person));
			});
			// gute Bewertungen als Quelle (die besten je Person), gemessen am eigenen Maßstab der Person:
			// bei großzügigen Bewertern zählt eine 7 wenig, bei strengen viel
			const scale = tmdb.ratingScale(rows.filter((r) => r.getString('status') === 'seen').map((r) => r.getInt('rating')));
			rows
				.filter((r) => r.getString('status') === 'seen' && r.getInt('rating') && scale.z(r.getInt('rating')) >= 0)
				.slice(0, REC_SOURCES_PER_MEMBER)
				.forEach((r) =>
					liked.push({
						type: r.getString('media_type'),
						id: r.getInt('tmdb_id'),
						weight: Math.min(2.2, 1 + 0.6 * scale.z(r.getInt('rating'))),
						title: r.getString('title')
					})
				);
		});

		// 2. Direkte Vorschläge
		app.findRecordsByFilter('group_suggestions', 'group = {:g}', 'created', 500, 0, { g: groupId }).forEach((s) => {
			const e = entry(s.getString('media_type'), s.getInt('tmdb_id'), {
				title: s.getString('title'),
				poster: s.getString('poster'),
				year: s.getInt('year')
			});
			const by = s.getString('suggested_by');
			e.suggestedBy.push({ id: by, name: members[by] || '?', suggestionId: s.id });
		});

		// 3. Empfehlungen aus guten Bewertungen der Gruppe
		liked.forEach((src) => {
			let list = [];
			try {
				list = tmdb.similar(src.type, src.id, language, app).results;
			} catch (_) {
				return;
			}
			list.slice(0, 15).forEach((item, rank) => {
				if (!tmdb.goodEnough(item)) return;
				const e = entry(item.type, item.id, item);
				e.recPoints += src.weight * 1.5 * (1 - rank / 20);
				if (e.because.indexOf(src.title) === -1 && e.because.length < 3) e.because.push(src.title);
			});
		});

		// Punkte
		let results = Object.keys(pool)
			.map((k) => pool[k])
			// nur echte Kandidaten: auf einer Watchlist, vorgeschlagen oder empfohlen
			.filter((e) => e.watchlist.length || e.suggestedBy.length || e.recPoints > 0)
			.map((e) => {
				let score = e.watchlist.length * 4 + e.suggestedBy.length * 4 + Math.min(e.recPoints, 8);
				if (e.watchlist.length >= 2) score += 3 * (e.watchlist.length - 1); // Überschneidung
				// Gesehen von anderen: gut bewertet = Empfehlung, aber weiter unten für die Gruppe
				const avgSeen = e.seen.length ? e.seen.reduce((s, p) => s + (p.rating || 6), 0) / e.seen.length : 0;
				score -= (e.seen.length / count) * 6;
				// alle haben ihn schon gesehen: ganz nach unten, aber nicht ausblenden (Spec 3.6)
				if (count && e.seen.length >= count) score -= 12;
				if (e.seen.length) score += (avgSeen - 6) * 0.5;
				if (e.notInterested.length) score -= 6 * e.notInterested.length;
				return Object.assign(e, { score: Math.round(score * 10) / 10 });
			})
			.sort((a, b) => b.score - a.score);

		if (opts.unseen) results = results.filter((e) => e.seen.length === 0);
		if (opts.type === 'movie' || opts.type === 'tv') results = results.filter((e) => e.type === opts.type);
		if (opts.genre && tmdb.GENRES[opts.genre]) {
			// Genres fehlen nur bei direkten Vorschlägen: aus dem Zwischenspeicher nachschlagen (die ersten 150 reichen)
			results = results.slice(0, 150).filter((e) => {
				if (!e.genres) {
					const info = tmdb.infoFor(app, e.type, e.id);
					e.genres = info ? info.genres : [];
				}
				return e.genres.indexOf(opts.genre) !== -1;
			});
		}

		let noServices = false;
		if (opts.services) {
			const ids = Object.keys(services).map(Number);
			if (!ids.length) {
				noServices = true;
				results = [];
			} else results = results.slice(0, 150).filter((e) => tmdb.availableOn(app, e.type, e.id, ids));
		}

		return {
			memberCount: count,
			noServices,
			results: results.slice(0, 40).map((e) => {
				delete e.recPoints;
				return e;
			})
		};
	}
};
