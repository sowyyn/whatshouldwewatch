// Top 10 Filme und Serien je Person (users.top_movie / users.top_tv)
import type { MediaType } from '#lib/tmdb.ts';
import type { TitleRef } from '#lib/library.svelte.ts';

export const TOP_MAX = 10;

export type TopList = TitleRef[];

/** Liste aus einem User-Datensatz lesen (fehlend oder kaputt = leer) */
export function readTop(user: Record<string, unknown> | null | undefined, type: MediaType): TopList {
	const raw = user?.[topField(type)];
	return Array.isArray(raw) ? (raw as TopList).slice(0, TOP_MAX) : [];
}

export function topField(type: MediaType): 'top_movie' | 'top_tv' {
	return type === 'movie' ? 'top_movie' : 'top_tv';
}
