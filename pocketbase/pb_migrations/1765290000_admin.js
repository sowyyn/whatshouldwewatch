/// <reference path="../pb_data/types.d.ts" />
// Admin-Bereich in der App: users.admin, nur über den Server setzbar (Befehl make-admin).

const BASE_RULE =
	'id = @request.auth.id && @request.body.email:isset = false && @request.body.login_key_hash:isset = false && @request.body.password:isset = false';

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.add(new BoolField({ name: 'admin' }));
		users.updateRule = BASE_RULE + ' && @request.body.admin:isset = false';
		app.save(users);
	},
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.removeByName('admin');
		users.updateRule = BASE_RULE;
		app.save(users);
	}
);
