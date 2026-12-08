/// <reference path="../pb_data/types.d.ts" />
// Sicherheitslücke schließen: Ohne Anmeldung ist @request.auth.id leer. Bei Personen ohne Gruppe
// ergab die Rückwärts-Verknüpfung NULL, und „NULL ?= ''“ galt als wahr – Namen und Bibliotheken
// waren so ohne Anmeldung lesbar. Jetzt verlangt jede Lese-, Änderungs- und Löschregel eine Anmeldung.

const COLLECTIONS = ['users', 'library', 'groups', 'memberships', 'group_suggestions', 'polls', 'poll_options', 'watch_events'];
const KINDS = ['listRule', 'viewRule', 'updateRule', 'deleteRule', 'createRule'];
const GUARD = "@request.auth.id != '' && ";

migrate(
	(app) => {
		COLLECTIONS.forEach((name) => {
			const c = app.findCollectionByNameOrId(name);
			KINDS.forEach((kind) => {
				const rule = c[kind];
				// null = nur Superuser, '' = alle: beide unverändert lassen (users.createRule ist null)
				if (rule === null || rule === undefined || rule === '' || rule.indexOf(GUARD) === 0) return;
				c[kind] = `${GUARD}(${rule})`;
			});
			app.save(c);
		});
	},
	(app) => {
		COLLECTIONS.forEach((name) => {
			const c = app.findCollectionByNameOrId(name);
			KINDS.forEach((kind) => {
				const rule = c[kind];
				if (rule && rule.indexOf(GUARD) === 0) c[kind] = rule.slice(GUARD.length + 1, -1);
			});
			app.save(c);
		});
	}
);
