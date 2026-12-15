/// <reference path="../pb_data/types.d.ts" />
// Konten nicht selbst über die API löschen: das ginge an der Übergabe von Gruppen vorbei.
// Entfernen läuft über den Admin-Bereich (wsww_admin.js removeUser).

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.deleteRule = null;
		app.save(users);
	},
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.deleteRule = "@request.auth.id != '' && (id = @request.auth.id)";
		app.save(users);
	}
);
