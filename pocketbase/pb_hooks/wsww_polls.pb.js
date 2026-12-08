/// <reference path="../pb_data/types.d.ts" />
// Issue #10: Abstimmungen. Alle Zugriffe über diese Endpunkte (die Collections sind für Stimmen gesperrt).

// Abstimmung starten.  Body: { title?, hours?, veto?, options: [{ id, type, title, poster, year }] }
routerAdd(
	'POST',
	'/api/wsww/groups/{id}/polls',
	(e) => {
		const polls = require(`${__hooks}/wsww_polls.js`);
		const poll = polls.create($app, e.request.pathValue('id'), e.auth.id, e.requestInfo().body || {});
		return e.json(200, polls.state($app, poll.id, e.auth.id));
	},
	$apis.requireAuth('users')
);

// Abstimmungen einer Gruppe
routerAdd(
	'GET',
	'/api/wsww/groups/{id}/polls',
	(e) => {
		const polls = require(`${__hooks}/wsww_polls.js`);
		return e.json(200, polls.list($app, e.request.pathValue('id'), e.auth.id));
	},
	$apis.requireAuth('users')
);

// Zustand einer Abstimmung (eigene Stimmen; alle Stimmen erst nach dem Ende)
routerAdd(
	'GET',
	'/api/wsww/polls/{id}',
	(e) => {
		const polls = require(`${__hooks}/wsww_polls.js`);
		return e.json(200, polls.state($app, e.request.pathValue('id'), e.auth.id));
	},
	$apis.requireAuth('users')
);

// Abstimmen.  Body: { option, value: 0|1|2 }
routerAdd(
	'POST',
	'/api/wsww/polls/{id}/vote',
	(e) => {
		const polls = require(`${__hooks}/wsww_polls.js`);
		const body = e.requestInfo().body || {};
		return e.json(200, polls.vote($app, e.request.pathValue('id'), e.auth.id, String(body.option || ''), body.value));
	},
	$apis.requireAuth('users')
);

// Vorzeitig beenden (nur wer gestartet hat)
routerAdd(
	'POST',
	'/api/wsww/polls/{id}/close',
	(e) => {
		const polls = require(`${__hooks}/wsww_polls.js`);
		const poll = $app.findRecordById('polls', e.request.pathValue('id'));
		const u = require(`${__hooks}/wsww_utils.js`);
		if (poll.getString('created_by') !== e.auth.id) throw new ForbiddenError('poll_not_yours');
		if (!u.isMember($app, poll.getString('group'), e.auth.id)) throw new ForbiddenError('not_a_member');
		polls.close($app, poll);
		return e.json(200, polls.state($app, poll.id, e.auth.id));
	},
	$apis.requireAuth('users')
);

// „Haben wir geschaut“: Gewinner bei den Anwesenden als gesehen eintragen.  Body: { attendees: [userId] }  (Issue #11)
routerAdd(
	'POST',
	'/api/wsww/polls/{id}/watched',
	(e) => {
		const polls = require(`${__hooks}/wsww_polls.js`);
		const body = e.requestInfo().body || {};
		return e.json(200, polls.markWatched($app, e.request.pathValue('id'), e.auth.id, body.attendees));
	},
	$apis.requireAuth('users')
);

// Abgelaufene Abstimmungen alle 5 Minuten auswerten
cronAdd('wsww_close_due_polls', '*/5 * * * *', () => {
	const polls = require(`${__hooks}/wsww_polls.js`);
	const open = $app.findRecordsByFilter('polls', "status = 'open'", '', 500, 0);
	open.forEach((p) => {
		try {
			polls.closeIfDue($app, p);
		} catch (err) {
			console.log('wsww_close_due_polls', p.id, err);
		}
	});
});
