import type { RecordModel } from 'pocketbase';
import { pb } from '#lib/pocketbase.ts';
import { auth } from '#lib/auth.svelte.ts';
import type { MediaType } from '#lib/tmdb.ts';

export type LibraryStatus = 'seen' | 'watchlist' | 'not_interested';

export interface LibraryEntry extends RecordModel {
	user: string;
	tmdb_id: number;
	media_type: MediaType;
	status: LibraryStatus;
	/** 1–10; 0 = noch nicht bewertet */
	rating: number;
	/** ISO-Datum oder leer */
	seen_on: string;
	/** bei Serien: bis zu welcher Staffel; 0 = keine Angabe */
	season: number;
	title: string;
	poster: string;
	year: number;
	/** App-Genres (Schlüssel aus GENRES), vom Server gesetzt */
	genres?: string[] | null;
	/** TMDB-Bewertung (0 = unbekannt), vom Server gesetzt */
	vote?: number;
	created: string;
	updated: string;
}

/** Was wir zu einem Titel speichern, damit Listen ohne TMDB-Abfrage auskommen */
export interface TitleRef {
	id: number;
	type: MediaType;
	title: string;
	poster: string | null;
	year: number | null;
}

const key = (type: MediaType, id: number) => `${type}:${id}`;

let entries = $state<Record<string, LibraryEntry>>({});
let loaded = $state(false);
let loadedFor: string | null = null;

async function load() {
	const userId = auth.user?.id ?? null;
	if (!userId || loadedFor === userId) return;
	loadedFor = userId;
	const list = await pb.collection('library').getFullList<LibraryEntry>({
		filter: pb.filter('user = {:user}', { user: userId }),
		sort: '-updated',
		requestKey: null
	});
	entries = Object.fromEntries(list.map((e) => [key(e.media_type, e.tmdb_id), e]));
	loaded = true;
}

function put(entry: LibraryEntry) {
	entries = { ...entries, [key(entry.media_type, entry.tmdb_id)]: entry };
}

export const library = {
	get loaded() {
		return loaded;
	},
	get all(): LibraryEntry[] {
		return Object.values(entries);
	},

	load,

	/** Neu vom Server laden (z. B. nachdem „Haben wir geschaut“ Einträge angelegt hat) */
	async refresh() {
		loadedFor = null;
		await load();
	},

	/** Gesehen, aber noch nicht bewertet */
	get pending(): LibraryEntry[] {
		return Object.values(entries)
			.filter((e) => e.status === 'seen' && !e.rating)
			.sort((a, b) => b.updated.localeCompare(a.updated));
	},

	/** Abmelden: lokale Daten vergessen */
	reset() {
		entries = {};
		loaded = false;
		loadedFor = null;
	},

	get(type: MediaType, id: number): LibraryEntry | undefined {
		return entries[key(type, id)];
	},

	byStatus(status: LibraryStatus): LibraryEntry[] {
		return Object.values(entries).filter((e) => e.status === status);
	},

	/**
	 * Status setzen bzw. ändern. Wechsel weg von „gesehen“ löscht Bewertung, Datum und Staffel.
	 */
	async set(
		ref: TitleRef,
		status: LibraryStatus,
		extra: { rating?: number | null; seen_on?: string | null; season?: number | null } = {}
	): Promise<LibraryEntry> {
		const userId = auth.user?.id;
		if (!userId) throw new Error('not signed in');
		const existing = entries[key(ref.type, ref.id)];
		const seen = status === 'seen';
		const data = {
			user: userId,
			tmdb_id: ref.id,
			media_type: ref.type,
			status,
			rating: seen ? (extra.rating ?? existing?.rating ?? null) || null : null,
			seen_on: seen ? (extra.seen_on !== undefined ? extra.seen_on : existing?.seen_on) || null : null,
			season: seen && ref.type === 'tv' ? (extra.season !== undefined ? extra.season : existing?.season) || null : null,
			title: ref.title,
			poster: ref.poster ?? '',
			year: ref.year ?? null
		};
		const saved = existing
			? await pb.collection('library').update<LibraryEntry>(existing.id, data, { requestKey: null })
			: await pb.collection('library').create<LibraryEntry>(data, { requestKey: null });
		put(saved);
		return saved;
	},

	async remove(type: MediaType, id: number) {
		const existing = entries[key(type, id)];
		if (!existing) return;
		await pb.collection('library').delete(existing.id, { requestKey: null });
		const next = { ...entries };
		delete next[key(type, id)];
		entries = next;
	}
};
