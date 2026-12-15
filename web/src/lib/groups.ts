// Gruppen (Issue #8): eigene Gruppen mit Mitgliedern, Einladungen, Austreten/Entfernen.
import type { RecordModel } from 'pocketbase';
import { pb } from '#lib/pocketbase.ts';
import type { LibraryEntry } from '#lib/library.svelte.ts';

export interface Member {
	membershipId: string;
	id: string;
	name: string;
	joined: string;
}

export interface Group {
	id: string;
	name: string;
	owner: string;
	created: string;
	members: Member[];
}

interface MembershipRecord extends RecordModel {
	group: string;
	user: string;
	created: string;
	expand?: {
		group?: RecordModel & { name: string; owner: string; created: string };
		user?: RecordModel & { name: string };
	};
}

/** Alle Gruppen, in denen ich bin, mit Mitgliedern (älteste Mitglieder zuerst) */
export async function listGroups(): Promise<Group[]> {
	const rows = await pb.collection('memberships').getFullList<MembershipRecord>({
		expand: 'group,user',
		sort: 'created',
		requestKey: null
	});
	const byGroup = new Map<string, Group>();
	for (const m of rows) {
		const g = m.expand?.group;
		const u = m.expand?.user;
		if (!g || !u) continue;
		if (!byGroup.has(g.id)) byGroup.set(g.id, { id: g.id, name: g.name, owner: g.owner, created: g.created, members: [] });
		byGroup.get(g.id)!.members.push({ membershipId: m.id, id: u.id, name: u.name, joined: m.created });
	}
	return [...byGroup.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getGroup(id: string): Promise<Group | null> {
	return (await listGroups()).find((g) => g.id === id) ?? null;
}

export function createGroup(name: string): Promise<RecordModel> {
	return pb.send('/api/wsww/groups', { method: 'POST', body: { name } });
}

export function renameGroup(id: string, name: string) {
	return pb.collection('groups').update(id, { name });
}

export function deleteGroup(id: string) {
	return pb.collection('groups').delete(id);
}

/** Austreten (eigene Mitgliedschaft) bzw. als Ersteller/in jemanden entfernen */
export function removeMembership(membershipId: string) {
	return pb.collection('memberships').delete(membershipId);
}

export async function createGroupInvite(groupId: string, note: string) {
	const res = await pb.send<{ token: string; expiresAt: string }>('/api/wsww/invites', {
		method: 'POST',
		body: { group: groupId, note }
	});
	return { link: `${location.origin}/einladung#token=${res.token}`, expiresAt: res.expiresAt };
}

export interface InviteInfo {
	valid: boolean;
	reason?: string;
	group?: { id: string; name: string };
	inviter?: string;
}

export function inviteInfo(token: string): Promise<InviteInfo> {
	return pb.send('/api/wsww/invites/info', { method: 'POST', body: { token }, requestKey: null });
}

export function joinGroup(token: string): Promise<{ group: { id: string; name: string } }> {
	return pb.send('/api/wsww/invites/join', { method: 'POST', body: { token } });
}

/** Bibliothek einer anderen Person (nur möglich, wenn man eine Gruppe teilt) */
export function memberLibrary(userId: string): Promise<LibraryEntry[]> {
	return pb.collection('library').getFullList<LibraryEntry>({
		filter: pb.filter('user = {:u}', { u: userId }),
		sort: '-updated',
		requestKey: null
	});
}

export function getMember(userId: string): Promise<RecordModel & { name: string }> {
	return pb.collection('users').getOne(userId, { requestKey: null });
}

// ---- Vorschläge in der Gruppe (Issue #9) ----

export interface PersonRating {
	id: string;
	name: string;
	rating?: number | null;
	suggestionId?: string;
}

export interface GroupSuggestion {
	id: number;
	type: 'movie' | 'tv';
	title: string;
	poster: string | null;
	year: number | null;
	score: number;
	watchlist: PersonRating[];
	seen: PersonRating[];
	notInterested: PersonRating[];
	suggestedBy: PersonRating[];
	/** Lieblingstitel der Gruppe, zu denen der Titel passt */
	because: string[];
}

export interface GroupSuggestions {
	memberCount: number;
	noServices: boolean;
	results: GroupSuggestion[];
}

export function getSuggestions(
	groupId: string,
	opts: { unseen?: boolean; services?: boolean; type?: 'all' | 'movie' | 'tv'; genre?: string | null },
	locale: string
) {
	return pb.send<GroupSuggestions>(`/api/wsww/groups/${groupId}/suggestions`, {
		query: {
			lang: locale,
			unseen: opts.unseen ? '1' : '',
			services: opts.services ? '1' : '',
			type: opts.type && opts.type !== 'all' ? opts.type : '',
			genre: opts.genre ?? ''
		},
		requestKey: null
	});
}

export function suggestTitle(
	groupId: string,
	userId: string,
	ref: { id: number; type: 'movie' | 'tv'; title: string; poster: string | null; year: number | null }
) {
	return pb.collection('group_suggestions').create({
		group: groupId,
		tmdb_id: ref.id,
		media_type: ref.type,
		suggested_by: userId,
		title: ref.title,
		poster: ref.poster ?? '',
		year: ref.year ?? null
	});
}

export function removeSuggestion(id: string) {
	return pb.collection('group_suggestions').delete(id);
}
