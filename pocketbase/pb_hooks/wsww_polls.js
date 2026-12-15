// Abstimmungen (Issue #10, Spec 3.7). Geladen per require(`${__hooks}/wsww_polls.js`).
//
// 👍 = 2 Punkte, 🤷 = 1, 👎 = 0. Mit Veto scheidet jeder Titel mit mindestens einem 👎 aus.
// Ende: Frist abgelaufen, alle haben alles bewertet, oder die Person, die gestartet hat, beendet.
// Gewinner: meiste Punkte; bei Gleichstand entscheidet das Los (wird angezeigt).

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 10;

function isPast(pbDate) {
	return !!pbDate && new Date(String(pbDate).replace(' ', 'T')).getTime() < Date.now();
}

function memberIds(app, groupId) {
	return app
		.findRecordsByFilter('memberships', 'group = {:g}', 'created', 500, 0, { g: groupId })
		.map((m) => m.getString('user'));
}

function optionsOf(app, pollId) {
	return app.findRecordsByFilter('poll_options', 'poll = {:p}', 'position', 50, 0, { p: pollId });
}

function votesOf(app, optionIds) {
	if (!optionIds.length) return [];
	const filter = optionIds.map((_, i) => `poll_option = {:o${i}}`).join(' || ');
	const params = {};
	optionIds.forEach((id, i) => (params[`o${i}`] = id));
	return app.findRecordsByFilter('votes', filter, '', 5000, 0, params);
}

module.exports = {
	MIN_OPTIONS,
	MAX_OPTIONS,

	create(app, groupId, userId, body) {
		const u = require(`${__hooks}/wsww_utils.js`);
		if (!u.isMember(app, groupId, userId)) throw new ForbiddenError('not_a_member');
		const items = Array.isArray(body.options) ? body.options : [];
		const seen = {};
		const clean = items
			.filter((o) => o && (o.type === 'movie' || o.type === 'tv') && Number(o.id) > 0)
			.filter((o) => (seen[o.type + o.id] ? false : (seen[o.type + o.id] = true)));
		if (clean.length < MIN_OPTIONS || clean.length > MAX_OPTIONS) throw new BadRequestError('poll_option_count');
		const hours = Math.max(1, Math.min(24 * 14, Number(body.hours) || 72));
		// Titel, Poster und Jahr vom Server (TMDB-Zwischenspeicher), nicht aus der Anfrage
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		clean.forEach((o) => {
			const d = tmdb.title(app, o.type, Number(o.id), 'de');
			o.title = d.title;
			o.poster = d.poster || '';
			o.year = d.year || null;
		});

		let poll = null;
		app.runInTransaction((tx) => {
			poll = new Record(tx.findCollectionByNameOrId('polls'));
			poll.set('group', groupId);
			poll.set('created_by', userId);
			poll.set('title', String(body.title || '').trim().slice(0, 80));
			poll.set('deadline', new Date(Date.now() + hours * 3600 * 1000).toISOString());
			poll.set('veto', !!body.veto);
			poll.set('status', 'open');
			poll.set('voters', []);
			tx.save(poll);
			const col = tx.findCollectionByNameOrId('poll_options');
			clean.forEach((o, i) => {
				const r = new Record(col);
				r.set('poll', poll.id);
				r.set('tmdb_id', Number(o.id));
				r.set('media_type', o.type);
				r.set('title', String(o.title || '').slice(0, 300));
				r.set('poster', String(o.poster || '').slice(0, 200));
				r.set('year', Number(o.year) || null);
				r.set('position', i);
				tx.save(r);
			});
		});
		return poll;
	},

	/** Stimme abgeben oder ändern (value 0, 1, 2) */
	vote(app, pollId, userId, optionId, value) {
		const u = require(`${__hooks}/wsww_utils.js`);
		const v = Number(value);
		if (!(v === 0 || v === 1 || v === 2)) throw new BadRequestError('vote_invalid');
		// Alles in einer Transaktion mit frisch gelesener Abstimmung: eine späte Stimme kann eine
		// gerade beendete Abstimmung sonst wieder auf „offen“ zurückschreiben
		app.runInTransaction((tx) => {
			const poll = tx.findRecordById('polls', pollId);
			if (!u.isMember(tx, poll.getString('group'), userId)) throw new ForbiddenError('not_a_member');
			this.closeIfDue(tx, poll);
			if (tx.findRecordById('polls', pollId).getString('status') !== 'open') throw new BadRequestError('poll_closed');
			const option = tx.findRecordById('poll_options', optionId);
			if (option.getString('poll') !== pollId) throw new BadRequestError('vote_invalid');

			let vote;
			try {
				vote = tx.findFirstRecordByFilter('votes', 'poll_option = {:o} && user = {:u}', { o: optionId, u: userId });
			} catch (_) {
				vote = new Record(tx.findCollectionByNameOrId('votes'));
				vote.set('poll_option', optionId);
				vote.set('user', userId);
			}
			vote.set('value', v);
			tx.save(vote);

			this.updateVoters(tx, poll);
		});
		return this.state(app, pollId, userId);
	},

	/** Wer hat alle Optionen bewertet? Bei allen Mitgliedern: beenden. */
	updateVoters(app, poll) {
		const options = optionsOf(app, poll.id);
		const votes = votesOf(app, options.map((o) => o.id));
		const perUser = {};
		votes.forEach((v) => (perUser[v.getString('user')] = (perUser[v.getString('user')] || 0) + 1));
		const done = Object.keys(perUser).filter((uid) => perUser[uid] >= options.length);
		poll.set('voters', done);
		app.save(poll); // löst Echtzeit-Update für die Mitglieder aus

		const members = memberIds(app, poll.getString('group'));
		if (members.length && members.every((m) => done.indexOf(m) !== -1)) this.close(app, poll);
	},

	closeIfDue(app, poll) {
		if (poll.getString('status') === 'open' && isPast(poll.getString('deadline'))) this.close(app, poll);
	},

	/** Auswerten und beenden (liest die Abstimmung frisch, damit sie nie zweimal ausgewertet wird) */
	close(app, stale) {
		app.runInTransaction((tx) => this.closeNow(tx, tx.findRecordById('polls', stale.id)));
	},

	closeNow(app, poll) {
		if (poll.getString('status') !== 'open') return;
		const options = optionsOf(app, poll.id);
		const votes = votesOf(app, options.map((o) => o.id));
		const veto = poll.getBool('veto');

		const results = options.map((o) => {
			const mine = votes.filter((v) => v.getString('poll_option') === o.id);
			const counts = { 2: 0, 1: 0, 0: 0 };
			let points = 0;
			mine.forEach((v) => {
				const val = v.getInt('value');
				counts[val]++;
				points += val;
			});
			return { option: o.id, points, yes: counts[2], meh: counts[1], no: counts[0], vetoed: veto && counts[0] > 0 };
		});

		let pool = results.filter((r) => !r.vetoed);
		let vetoIgnored = false;
		if (!pool.length) {
			// Alles per Veto raus: dann zählt nur die Punktzahl
			pool = results;
			vetoIgnored = veto;
		}
		const best = pool.reduce((m, r) => Math.max(m, r.points), -1);
		const top = pool.filter((r) => r.points === best);
		const winner = top[Math.floor(Math.random() * top.length)];

		poll.set('status', 'closed');
		poll.set('results', results);
		poll.set('winner', winner ? winner.option : '');
		poll.set('tie_broken', top.length > 1);
		poll.set('veto_ignored', vetoIgnored);
		poll.set('closed_at', new Date().toISOString());
		app.save(poll);
	},

	/**
	 * „Haben wir geschaut“ (Issue #11): den Gewinner bei allen Anwesenden als gesehen eintragen.
	 * Wer ihn schon bewertet hatte, behält die Bewertung. Ohne Bewertung entsteht „Bewertung offen“.
	 */
	markWatched(app, pollId, userId, attendeeIds) {
		const u = require(`${__hooks}/wsww_utils.js`);
		const poll = app.findRecordById('polls', pollId);
		const groupId = poll.getString('group');
		if (!u.isMember(app, groupId, userId)) throw new ForbiddenError('not_a_member');
		if (poll.getString('status') !== 'closed' || !poll.getString('winner')) throw new BadRequestError('poll_not_finished');

		const members = memberIds(app, groupId);
		const attendees = (Array.isArray(attendeeIds) ? attendeeIds : []).filter((id) => members.indexOf(id) !== -1);
		if (!attendees.length) throw new BadRequestError('attendees_missing');

		const winner = app.findRecordById('poll_options', poll.getString('winner'));
		const type = winner.getString('media_type');
		const tmdbId = winner.getInt('tmdb_id');
		const today = new Date().toISOString();

		app.runInTransaction((tx) => {
			let event;
			try {
				event = tx.findFirstRecordByFilter('watch_events', 'poll = {:p}', { p: pollId });
			} catch (_) {
				event = null;
			}
			// Nachträglich ändern darf nur, wer es eingetragen hat, oder wer die Abstimmung gestartet hat
			if (event && userId !== event.getString('recorded_by') && userId !== poll.getString('created_by')) {
				throw new ForbiddenError('not_allowed');
			}
			if (!event) {
				event = new Record(tx.findCollectionByNameOrId('watch_events'));
				event.set('group', groupId);
				event.set('poll', pollId);
				event.set('tmdb_id', tmdbId);
				event.set('media_type', type);
				event.set('title', winner.getString('title'));
				event.set('poster', winner.getString('poster'));
				event.set('year', winner.getInt('year') || null);
				event.set('watched_on', today);
			}
			event.set('attendees', attendees);
			event.set('recorded_by', userId);
			tx.save(event);

			attendees.forEach((uid) => {
				let entry;
				try {
					entry = tx.findFirstRecordByFilter('library', 'user = {:u} && media_type = {:t} && tmdb_id = {:i}', {
						u: uid,
						t: type,
						i: tmdbId
					});
				} catch (_) {
					entry = new Record(tx.findCollectionByNameOrId('library'));
					entry.set('user', uid);
					entry.set('tmdb_id', tmdbId);
					entry.set('media_type', type);
					entry.set('title', winner.getString('title'));
					entry.set('poster', winner.getString('poster'));
					entry.set('year', winner.getInt('year') || null);
				}
				if (entry.getString('status') !== 'seen') {
					entry.set('status', 'seen');
					entry.set('rating', null);
				}
				if (!entry.getString('seen_on')) entry.set('seen_on', today);
				tx.save(entry);
			});
		});

		// Mitglieder live benachrichtigen (Seite lädt neu)
		app.save(poll);
		return this.state(app, pollId, userId);
	},

	/** Alles für die Abstimmungsseite. Einzelne Stimmen anderer erst nach dem Ende. */
	state(app, pollId, userId) {
		const u = require(`${__hooks}/wsww_utils.js`);
		const poll = app.findRecordById('polls', pollId);
		const groupId = poll.getString('group');
		if (!u.isMember(app, groupId, userId)) throw new ForbiddenError('not_a_member');
		this.closeIfDue(app, poll);

		const group = app.findRecordById('groups', groupId);
		const ids = memberIds(app, groupId);
		const members = ids.map((id) => {
			const user = app.findRecordById('users', id);
			return { id, name: user.getString('name') };
		});
		const names = {};
		members.forEach((m) => (names[m.id] = m.name));

		const options = optionsOf(app, pollId);
		const votes = votesOf(app, options.map((o) => o.id));
		const closed = poll.getString('status') === 'closed';
		let results = [];
		try {
			results = JSON.parse(poll.getString('results') || '[]') || [];
		} catch (_) {}
		const resultBy = {};
		results.forEach((r) => (resultBy[r.option] = r));

		let voters = [];
		try {
			voters = JSON.parse(poll.getString('voters') || '[]') || [];
		} catch (_) {}

		let watched = null;
		try {
			const ev = app.findFirstRecordByFilter('watch_events', 'poll = {:p}', { p: pollId });
			watched = {
				on: ev.getString('watched_on'),
				attendees: ev.getStringSlice('attendees').map((id) => ({ id, name: names[id] || '?' }))
			};
		} catch (_) {}

		return {
			id: poll.id,
			watched,
			group: { id: groupId, name: group.getString('name') },
			title: poll.getString('title'),
			createdBy: { id: poll.getString('created_by'), name: names[poll.getString('created_by')] || '' },
			deadline: poll.getString('deadline'),
			veto: poll.getBool('veto'),
			status: poll.getString('status'),
			created: poll.getString('created'),
			closedAt: poll.getString('closed_at'),
			members,
			voters,
			winner: poll.getString('winner'),
			tieBroken: poll.getBool('tie_broken'),
			vetoIgnored: poll.getBool('veto_ignored'),
			options: options.map((o) => {
				const mineVote = votes.filter((v) => v.getString('poll_option') === o.id && v.getString('user') === userId)[0];
				const out = {
					id: o.id,
					tmdbId: o.getInt('tmdb_id'),
					type: o.getString('media_type'),
					title: o.getString('title'),
					poster: o.getString('poster') || null,
					year: o.getInt('year') || null,
					myVote: mineVote ? mineVote.getInt('value') : null
				};
				if (closed) {
					const r = resultBy[o.id] || { points: 0, yes: 0, meh: 0, no: 0, vetoed: false };
					out.result = r;
					out.votes = votes
						.filter((v) => v.getString('poll_option') === o.id)
						.map((v) => ({ id: v.getString('user'), name: names[v.getString('user')] || '?', value: v.getInt('value') }));
				}
				return out;
			})
		};
	},

	/** Abstimmungen einer Gruppe: offene zuerst, dann die letzten beendeten */
	list(app, groupId, userId) {
		const u = require(`${__hooks}/wsww_utils.js`);
		if (!u.isMember(app, groupId, userId)) throw new ForbiddenError('not_a_member');
		const polls = app.findRecordsByFilter('polls', 'group = {:g}', '-created', 20, 0, { g: groupId });
		polls.forEach((p) => this.closeIfDue(app, p));
		const memberCount = memberIds(app, groupId).length;
		return polls.map((p) => {
			const options = optionsOf(app, p.id);
			const winner = options.filter((o) => o.id === p.getString('winner'))[0];
			let voters = [];
			try {
				voters = JSON.parse(p.getString('voters') || '[]') || [];
			} catch (_) {}
			return {
				id: p.id,
				title: p.getString('title'),
				status: p.getString('status'),
				deadline: p.getString('deadline'),
				created: p.getString('created'),
				optionCount: options.length,
				voterCount: voters.length,
				memberCount,
				voted: voters.indexOf(userId) !== -1,
				winner: winner
					? { title: winner.getString('title'), poster: winner.getString('poster') || null, tmdbId: winner.getInt('tmdb_id'), type: winner.getString('media_type') }
					: null
			};
		});
	}
};
