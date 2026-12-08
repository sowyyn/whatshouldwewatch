// Top 10 Filme und Serien je Person (users.top_movie / users.top_tv)
import type { MediaType } from '#lib/tmdb.ts';
import type { TitleRef } from '#lib/library.svelte.ts';

export const TOP_MAX = 10;

export type TopList = TitleRef[];

/** Liste aus einem User-Datensatz lesen (fehlend oder kaputt = leer) */
export function readTop(user: Record<string, unknown> | null | undefined, type: MediaType): TopList {
	const raw = user?.[type === 'movie' ? 'top_movie' : 'top_tv'];
	return Array.isArray(raw) ? (raw as TopList).slice(0, TOP_MAX) : [];
}

export const topField = (type: MediaType) => (type === 'movie' ? 'top_movie' : 'top_tv');
