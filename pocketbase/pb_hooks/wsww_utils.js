// Gemeinsame Helfer für die Hooks. PocketBase führt jeden Handler isoliert aus,
// deshalb wird diese Datei in jedem Handler per require(`${__hooks}/wsww_utils.js`) geladen.

const INVITE_DAYS = 7;
const SECRET_LENGTH = 40; // ca. 238 Bit Zufall (A-Z, a-z, 0-9)

module.exports = {
	INVITE_DAYS,

	/** Neues Geheimnis (Einladungs- bzw. Anmeldeschlüssel) */
	newSecret() {
		return $security.randomString(SECRET_LENGTH);
	},

	/** Gespeichert wird nur der Hash, nie das Geheimnis selbst */
	hash(secret) {
		return $security.sha256(String(secret));
	},

	/** Ablaufdatum als ISO-Zeitstempel */
	expiresIn(days) {
		return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
	},

	/** Ist ein PocketBase-Datum (z. B. "2026-12-15 10:00:00.000Z") schon vorbei? */
	isPast(pbDate) {
		if (!pbDate) return true;
		return new Date(String(pbDate).replace(' ', 'T')).getTime() < Date.now();
	},

	/** Einladung anlegen; gibt das (ungehashte) Token zurück */
	createInvite(app, createdById, note) {
		const token = this.newSecret();
		const invite = new Record(app.findCollectionByNameOrId('invites'));
		invite.set('token_hash', this.hash(token));
		if (createdById) invite.set('created_by', createdById);
		invite.set('note', String(note || '').trim().slice(0, 80));
		invite.set('expires_at', this.expiresIn(INVITE_DAYS));
		app.save(invite);
		return { token, expiresAt: invite.getString('expires_at') };
	},

	/** Neuen Anmeldeschlüssel für eine Person setzen; der alte wird ungültig */
	rotateLoginKey(app, user) {
		const key = this.newSecret();
		user.set('login_key_hash', this.hash(key));
		app.save(user);
		return key;
	},

	/** Basis-Adresse der Web-App für Links in der Konsole */
	appUrl() {
		return ($os.getenv('WSWW_APP_URL') || 'http://localhost:5173').replace(/\/$/, '');
	}
};
