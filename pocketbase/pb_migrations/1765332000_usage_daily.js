/// <reference path="../pb_data/types.d.ts" />
// Anonyme Nutzungszahlen pro Tag (nur Summen je Bereich bzw. Liste, ohne Personenbezug).
// Das PocketBase-Protokoll wird nach 5 Tagen gelöscht; diese Tageszahlen bleiben für die Statistik.

migrate(
	(app) => {
		const usage = new Collection({
			type: 'base',
			name: 'usage_daily',
			// nur über den Admin-Bereich lesbar (eigener Endpunkt), nicht direkt per API
			listRule: null,
			viewRule: null,
			createRule: null,
			updateRule: null,
			deleteRule: null,
			fields: [
				{ type: 'text', name: 'day', required: true, max: 10 },
				{ type: 'text', name: 'key', required: true, max: 80 },
				{ type: 'number', name: 'n', min: 0, onlyInt: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_usage_daily_day_key ON usage_daily (day, `key`)']
		});
		app.save(usage);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('usage_daily'));
	}
);
