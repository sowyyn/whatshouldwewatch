import { ClientResponseError, type RecordModel } from 'pocketbase';
import { applyAccent } from '#lib/accent.ts';
import { pb } from '#lib/pocketbase.ts';
import { i18n, type Locale } from '#lib/i18n/index.svelte.ts';

/** Gespeicherter Anmeldeschlüssel dieses Geräts (nur hier, der Server kennt nur den Hash). */
const KEY_STORAGE = 'wsww.loginKey';

export interface User extends RecordModel {
	name: string;
	language?: Locale | '';
	services?: number[];
	/** Lieblingsgenres (Schlüssel aus GENRES in tmdb.ts) */
	genres?: string[];
	/** Genres, die die Person weniger sehen will */
	genres_less?: string[];
	/** gewählte Akzentfarbe (lib/accent.ts), leer = Bernstein */
	accent?: string;
	/** darf den Admin-Bereich sehen (nur über den Server setzbar) */
	admin?: boolean;
	/** Top 10 (siehe top10.ts) */
	top_movie?: unknown;
	top_tv?: unknown;
}

let user = $state<User | null>(pb.authStore.isValid ? (pb.authStore.record as User) : null);
let loginKey = $state<string | null>(localStorage.getItem(KEY_STORAGE));

pb.authStore.onChange((_token, record) => {
	user = pb.authStore.isValid ? (record as User) : null;
	// Akzentfarbe des Kontos übernehmen (gilt so auf allen Geräten)
	if (user?.accent) applyAccent(user.accent);
});

function rememberKey(key: string) {
	loginKey = key;
	localStorage.setItem(KEY_STORAGE, key);
}

function applyUserLanguage(record: User) {
	if (record.language === 'de' || record.language === 'en') i18n.locale = record.language;
}

/** Fehlercode aus einer PocketBase-Antwort, z. B. "invite_used" */
export function errorCode(err: unknown): string {
	if (err instanceof ClientResponseError) {
		if (err.status === 0) return 'network';
		return String(err.response?.message ?? '')
			.replace(/\.$/, '')
			.toLowerCase();
	}
	return 'unknown';
}

export const auth = {
	get user() {
		return user;
	},
	get loginKey() {
		return loginKey;
	},
	/** Persönlicher Anmeldelink dieses Geräts, falls bekannt */
	get loginLink(): string | null {
		return loginKey ? `${location.origin}/login#key=${loginKey}` : null;
	},

	/** Beim App-Start: Sitzung erneuern; abgelaufene Sitzungen mit gespeichertem Schlüssel neu anmelden */
	async restore() {
		try {
			if (pb.authStore.isValid) {
				await pb.collection('users').authRefresh({ requestKey: null });
				return;
			}
		} catch (err) {
			if (errorCode(err) === 'network') return; // offline: bestehende Sitzung behalten
			pb.authStore.clear();
		}
		if (loginKey) {
			try {
				await this.loginWithKey(loginKey);
			} catch {
				/* Schlüssel ungültig: Person sieht den Willkommensbildschirm */
			}
		}
	},

	async redeemInvite(token: string, name: string) {
		const res = await pb.send<{ token: string; record: User; meta: { loginKey: string } }>(
			'/api/wsww/invites/redeem',
			{ method: 'POST', body: { token, name, language: i18n.locale } }
		);
		pb.authStore.save(res.token, res.record);
		rememberKey(res.meta.loginKey);
	},

	async loginWithKey(key: string) {
		const res = await pb.send<{ token: string; record: User }>('/api/wsww/login', {
			method: 'POST',
			body: { key }
		});
		pb.authStore.save(res.token, res.record);
		rememberKey(key);
		applyUserLanguage(res.record);
	},

	async rotateKey() {
		const res = await pb.send<{ key: string }>('/api/wsww/login-key/rotate', { method: 'POST' });
		rememberKey(res.key);
	},

	async createInvite(note: string) {
		const res = await pb.send<{ token: string; expiresAt: string }>('/api/wsww/invites', {
			method: 'POST',
			body: { note }
		});
		return { link: `${location.origin}/einladung#token=${res.token}`, expiresAt: res.expiresAt };
	},

	async updateProfile(
		data: Partial<Pick<User, 'name' | 'language' | 'services' | 'genres' | 'genres_less' | 'top_movie' | 'top_tv' | 'accent'>>
	) {
		if (!user) return;
		const record = await pb.collection('users').update<User>(user.id, data);
		pb.authStore.save(pb.authStore.token, record);
	},

	logout() {
		pb.authStore.clear();
		loginKey = null;
		localStorage.removeItem(KEY_STORAGE);
	}
};

/** Liest einen Wert aus dem URL-Fragment (#token=… bzw. #key=…) */
export function hashParam(name: string): string {
	return new URLSearchParams(location.hash.slice(1)).get(name) ?? '';
}
