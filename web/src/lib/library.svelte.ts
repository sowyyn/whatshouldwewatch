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
	/** alt: bis zu welcher Staffel (ersetzt durch seasons) */
	season: number;
	/** bei Serien: gesehene Staffeln; leer = ganze Serie */
	seasons?: number[] | null;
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
/** laufendes Laden; weitere Aufrufe warten darauf statt leer zurückzukehren */
let loading: Promise<void> | null = null;

function load(): Promise<void> {
	const userId = auth.user?.id ?? null;
	if (!userId || loadedFor === userId) return loading ?? Promise.resolve();
	loadedFor = userId;
	loading = pb
		.collection('library')
		.getFullList<LibraryEntry>({
			filter: pb.filter('user = {:user}', { user: userId }),
			sort: '-updated',
			requestKey: null
		})
		.then((list) => {
			entries = Object.fromEntries(list.map((e) => [key(e.media_type, e.tmdb_id), e]));
			loaded = true;
		})
		.catch((err) => {
			// beim nächsten Aufruf erneut versuchen
			loadedFor = null;
			throw err;
		})
		.finally(() => (loading = null));
	return loading;
}

function put(entry: LibraryEntry) {
	entries = { ...entries, [key(entry.media_type, entry.tmdb_id)]: entry };
}

/** Staffeln kurz: „St. 1–3, 5“; leer = ganze Serie */
export function seasonsText(seasons: number[] | null | undefined, t: (k: 'library.wholeSeries' | 'library.seasonsShort', p?: Record<string, string | number>) => string): string {
	const list = [...(seasons ?? [])].sort((a, b) => a - b);
	if (!list.length) return t('library.wholeSeries');
	const parts: string[] = [];
	for (let i = 0; i < list.length; i++) {
		let j = i;
		while (j + 1 < list.length && list[j + 1] === list[j] + 1) j++;
		parts.push(j > i ? `${list[i]}–${list[j]}` : `${list[i]}`);
		i = j;
	}
	return t('library.seasonsShort', { list: parts.join(', ') });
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
		extra: { rating?: number | null; seen_on?: string | null; seasons?: number[] | null } = {}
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
			season: null,
			seasons: seen && ref.type === 'tv' ? (extra.seasons !== undefined ? extra.seasons : existing?.seasons) || [] : [],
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
