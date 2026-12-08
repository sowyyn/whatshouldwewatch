import { pb } from '#lib/pocketbase.ts';
import { i18n } from '#lib/i18n/index.svelte.ts';

export type MediaType = 'movie' | 'tv';

export interface TitleSummary {
	id: number;
	type: MediaType;
	title: string;
	originalTitle: string;
	year: number | null;
	poster: string | null;
	backdrop: string | null;
	overview: string;
	rating: number | null;
	votes: number;
}

export interface CastMember {
	name: string;
	character: string;
	profile: string | null;
}

export interface TitleDetail extends TitleSummary {
	tagline: string;
	genres: string[];
	runtime: number | null;
	episodeRuntime: number | null;
	seasons: number | null;
	episodes: number | null;
	status: string;
	lastYear: number | null;
	directors: string[];
	cast: CastMember[];
	overviewLang?: 'en';
}

export interface SearchPage {
	page: number;
	totalPages: number;
	results: TitleSummary[];
}

/** Bildgrößen laut TMDB-Konfiguration */
type ImageSize = 'w185' | 'w342' | 'w500' | 'w780' | 'w1280';

export function imageUrl(path: string | null, size: ImageSize): string | null {
	return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

export function titleHref(item: Pick<TitleSummary, 'type' | 'id'>): string {
	return `/titel/${item.type}/${item.id}`;
}

export function searchTitles(q: string, page = 1, signal?: AbortSignal): Promise<SearchPage> {
	return pb.send<SearchPage>('/api/wsww/tmdb/search', {
		query: { q, page, lang: i18n.locale },
		requestKey: null,
		signal
	});
}

export function getTitle(type: MediaType, id: number): Promise<TitleDetail> {
	return pb.send<TitleDetail>(`/api/wsww/tmdb/title/${type}/${id}`, {
		query: { lang: i18n.locale },
		requestKey: null
	});
}
