// Admin-Bereich: nur für Konten mit users.admin (der Server prüft das bei jeder Anfrage)
import { pb } from '#lib/pocketbase.ts';

export interface AdminUser {
	id: string;
	name: string;
	admin: boolean;
	created: string;
	seen: number;
	watchlist: number;
	groups: number;
}

export interface AdminInvite {
	id: string;
	note: string;
	created: string;
	expiresAt: string;
	by: string;
	group: string;
}

export interface AdminOverview {
	stats: { users: number; groups: number; library: number; polls: number };
	users: AdminUser[];
	invites: AdminInvite[];
}

export function getOverview(): Promise<AdminOverview> {
	return pb.send('/api/wsww/admin', { requestKey: null });
}

/** Neuer Anmeldelink; der bisherige Link der Person funktioniert danach nicht mehr */
export async function newLoginLink(userId: string): Promise<string> {
	const res = await pb.send<{ key: string }>(`/api/wsww/admin/users/${userId}/login-key`, { method: 'POST' });
	return `${location.origin}/login#key=${res.key}`;
}

export function removeUser(userId: string): Promise<void> {
	return pb.send(`/api/wsww/admin/users/${userId}`, { method: 'DELETE' });
}

export function revokeInvite(inviteId: string): Promise<void> {
	return pb.send(`/api/wsww/admin/invites/${inviteId}`, { method: 'DELETE' });
}

/** Anonyme Nutzungsstatistik: nur Summen, keine Namen */
export interface AdminStats {
	totals: { users: number; groups: number; seen: number; rated: number; watchlist: number; polls: number; watched: number };
	weeks: { week: string; added: number; rated: number; active: number }[];
	areas: { key: string; n: number }[];
	lists: { key: string; title: string; n: number }[];
	logsSince: string | null;
	topSeen: { title: string; type: 'movie' | 'tv'; n: number; avg: number | null }[];
	topWatchlist: { title: string; type: 'movie' | 'tv'; n: number }[];
	genres: { key: string; n: number }[];
}

export function getStats(): Promise<AdminStats> {
	return pb.send('/api/wsww/admin/stats', { requestKey: null });
}
