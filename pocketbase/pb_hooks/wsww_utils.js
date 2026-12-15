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
	createInvite(app, createdById, note, groupId) {
		// höchstens 20 offene Einladungen je Person
		if (createdById) {
			const open = app.findRecordsByFilter('invites', "created_by = {:u} && used_by = ''", '', 0, 0, { u: createdById });
			if (open.filter((i) => !this.isPast(i.getString('expires_at'))).length >= 20) throw new BadRequestError('invite_limit');
		}
		const token = this.newSecret();
		const invite = new Record(app.findCollectionByNameOrId('invites'));
		invite.set('token_hash', this.hash(token));
		if (createdById) invite.set('created_by', createdById);
		if (groupId) invite.set('group', groupId);
		invite.set('note', String(note || '').trim().slice(0, 80));
		invite.set('expires_at', this.expiresIn(INVITE_DAYS));
		app.save(invite);
		return { token, expiresAt: invite.getString('expires_at') };
	},

	/** Gültige Einladung zum Token finden, sonst passender Fehler */
	findValidInvite(app, token) {
		let invite;
		try {
			invite = app.findFirstRecordByData('invites', 'token_hash', this.hash(token));
		} catch (_) {
			throw new BadRequestError('invite_invalid');
		}
		if (invite.getString('used_by')) throw new BadRequestError('invite_used');
		if (this.isPast(invite.getString('expires_at'))) throw new BadRequestError('invite_expired');
		// Gruppen-Einladung von jemandem, der nicht mehr in der Gruppe ist: ungültig
		const group = invite.getString('group');
		const by = invite.getString('created_by');
		if (group && by && !this.isMember(app, group, by)) throw new BadRequestError('invite_invalid');
		return invite;
	},

	/**
	 * Kommt die Anfrage aus dem Heimnetz bzw. Tailnet und nicht über die öffentliche Adresse?
	 * Hinter Tailscale Funnel kommen Anfragen über das Docker-Netz (172.x) und mit einem *.ts.net-Host an;
	 * Anfragen aus dem Heimnetz behalten ihre 192.168.x-Adresse, direkte Tailnet-Anfragen ihre 100.x/fd7a:-Adresse.
	 */
	fromInside(e) {
		const ip = String(e.remoteIP() || '').toLowerCase();
		const host = String((e.request && e.request.host) || '').toLowerCase();
		const inside =
			/^192\.168\./.test(ip) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip) || /^fd7a:115c:a1e0:/.test(ip);
		return inside && !/\.ts\.net(:\d+)?$/.test(host);
	},

	/** Ist die Person Mitglied der Gruppe? */
	isMember(app, groupId, userId) {
		try {
			app.findFirstRecordByFilter('memberships', 'group = {:g} && user = {:u}', { g: groupId, u: userId });
			return true;
		} catch (_) {
			return false;
		}
	},

	/** Mitgliedschaft anlegen (falls noch nicht vorhanden) */
	addMember(app, groupId, userId) {
		if (this.isMember(app, groupId, userId)) return;
		const m = new Record(app.findCollectionByNameOrId('memberships'));
		m.set('group', groupId);
		m.set('user', userId);
		app.save(m);
	},

	/** Neuen Anmeldeschlüssel für eine Person setzen; der alte wird ungültig */
	rotateLoginKey(app, user) {
		const key = this.newSecret();
		user.set('login_key_hash', this.hash(key));
		// alte Sitzungen beenden: wer den alten Link hatte, ist danach abgemeldet
		user.refreshTokenKey();
		app.save(user);
		return key;
	},

	/** Basis-Adresse der Web-App für Links in der Konsole */
	appUrl() {
		return ($os.getenv('WSWW_APP_URL') || 'http://localhost:5173').replace(/\/$/, '');
	}
};
