// Admin-Bereich (nur Konten mit users.admin). Geladen per require(`${__hooks}/wsww_admin.js`).

function count(app, collection, filter, params) {
	return app.countRecords(collection, $dbx.exp(filter || '1=1', params || {}));
}

module.exports = {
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
