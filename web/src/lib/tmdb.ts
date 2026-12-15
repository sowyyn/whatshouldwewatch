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
	/** App-Genres (vom Server aus den TMDB-Genres abgeleitet) */
	genres?: string[];
}

export interface CastMember {
	id: number;
	name: string;
	character: string;
	profile: string | null;
}

export interface PersonRef {
	id: number;
	name: string;
}

export interface PersonSummary {
	id: number;
	type: 'person';
	title: string;
	profile: string | null;
	department: string;
	knownFor: string[];
}

export interface PersonCredit extends TitleSummary {
	roles: string[];
	episodes: number | null;
}

export interface PersonDetail {
	id: number;
	type: 'person';
	name: string;
	profile: string | null;
	biography: string;
	biographyLang?: 'en';
	birthday: string | null;
	deathday: string | null;
	placeOfBirth: string;
	department: string;
	knownFor: PersonCredit[];
	credits: PersonCredit[];
}

export function personHref(id: number): string {
	return `/person/${id}`;
}

export function getPerson(id: number): Promise<PersonDetail> {
	return pb.send<PersonDetail>(`/api/wsww/tmdb/person/${id}`, {
		query: { lang: i18n.locale },
		requestKey: null
	});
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
	directors: PersonRef[];
	cast: CastMember[];
	overviewLang?: 'en';
	imdbId?: string | null;
	providersDE?: WatchProviders | null;
}

export interface SearchPage {
	page: number;
	totalPages: number;
	results: (TitleSummary | PersonSummary)[];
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
	// POST: der Suchbegriff steht so nicht in der Adresse (und nicht im Server-Protokoll)
	return pb.send<SearchPage>('/api/wsww/tmdb/search', {
		method: 'POST',
		body: { q, page, lang: i18n.locale },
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

export interface Ratings {
	imdb: { rating: number; votes: number | null; id: string } | null;
	rottenTomatoes: number | null;
	metacritic: number | null;
}

/** IMDb-, Rotten-Tomatoes- und Metacritic-Werte (über OMDb, separat geladen) */
export function getRatings(type: MediaType, id: number): Promise<Ratings> {
	return pb.send<Ratings>(`/api/wsww/ratings/${type}/${id}`, { requestKey: null });
}

export type DeckSource =
	| 'known-movie'
	| 'known-tv'
	| 'popular-movie'
	| 'popular-tv'
	| 'top-movie'
	| 'top-tv'
	| 'trash-movie'
	| `genre:${string}:${'movie' | 'tv'}`;

/** Genres fürs Wischen (Schlüssel wie im Server, wsww_tmdb.js GENRES); tv: false = gibt es bei Serien nicht */
export const GENRES: { key: string; tv: boolean }[] = [
	{ key: 'action', tv: true },
	{ key: 'adventure', tv: true },
	{ key: 'comedy', tv: true },
	{ key: 'drama', tv: true },
	{ key: 'crime', tv: true },
	{ key: 'thriller', tv: true },
	{ key: 'horror', tv: false },
	{ key: 'scifi', tv: true },
	{ key: 'fantasy', tv: true },
	{ key: 'romance', tv: false },
	{ key: 'animation', tv: true },
	{ key: 'anime', tv: true },
	{ key: 'documentary', tv: true },
	{ key: 'family', tv: true },
	{ key: 'mystery', tv: true },
	{ key: 'history', tv: true }
];

/** Karten für das Nachtragen per Wischen */
export function getDeck(source: DeckSource, page: number): Promise<{ page: number; totalPages: number; results: TitleSummary[] }> {
	return pb.send(`/api/wsww/tmdb/deck`, { query: { source, page, lang: i18n.locale }, requestKey: null });
}

/** Ähnliche Titel (TMDB-Empfehlungen) */
export function getSimilar(type: MediaType, id: number): Promise<{ results: TitleSummary[] }> {
	return pb.send(`/api/wsww/tmdb/similar/${type}/${id}`, { query: { lang: i18n.locale }, requestKey: null });
}

export interface Recommendation extends TitleSummary {
	score: number;
	/** eigene Lieblingstitel, die zu dieser Empfehlung führen */
	because: string[];
	/** „Für heute Abend“: kommt von der eigenen Watchlist */
	fromWatchlist?: boolean;
}

export interface RecommendationList {
	needMore: boolean;
	basedOn: number;
	results: Recommendation[];
	/** Filter „nur meine Dienste“ an, aber keine Dienste gewählt */
	noServices?: boolean;
}

/** Persönliche Empfehlungen aus den eigenen gut bewerteten Titeln */
export function getRecommendations(
	onlyMine = false,
	trash = false,
	filter: { type?: 'all' | MediaType; genre?: string | null; tonight?: boolean } = {}
): Promise<RecommendationList> {
	return pb.send('/api/wsww/recommendations', {
		query: {
			lang: i18n.locale,
			mine: onlyMine ? '1' : '',
			trash: trash ? '1' : '',
			type: filter.type && filter.type !== 'all' ? filter.type : '',
			genre: filter.genre ?? '',
			tonight: filter.tonight ? '1' : ''
		},
		requestKey: null
	});
}

/** „weil du X und Y mochtest“ */
export function becauseText(because: string[], t: (k: 'rec.because1' | 'rec.because2', v: Record<string, string>) => string) {
	if (because.length >= 2) return t('rec.because2', { a: because[0], b: because[1] });
	return because[0] ? t('rec.because1', { a: because[0] }) : '';
}

export interface Provider {
	id: number;
	name: string;
	logo: string | null;
	priority: number;
}

export interface ProviderOffer {
	provider_id: number;
	provider_name: string;
	logo_path: string | null;
	display_priority: number;
}

/** Angaben, wo ein Titel in Deutschland läuft (Daten von JustWatch über TMDB) */
export interface WatchProviders {
	link?: string;
	flatrate?: ProviderOffer[];
	free?: ProviderOffer[];
	ads?: ProviderOffer[];
	rent?: ProviderOffer[];
	buy?: ProviderOffer[];
}

/** Alle Streaminganbieter in Deutschland */
export function getProviders(): Promise<Provider[]> {
	return pb.send('/api/wsww/tmdb/providers', { query: { lang: i18n.locale }, requestKey: null });
}

/** Listen zum Durchscrollen (Studios, Top 100 nach Genre, Filmreihen, Themen, Sender) */
export interface ListRef {
	key: string;
	title: string;
	type: MediaType;
	/** Sortierung wählbar (bekannteste, beste, neueste) */
	sorts: boolean;
}

export interface ListGroup {
	key: string;
	title: string;
	lists: ListRef[];
}

export type ListSort = 'known' | 'best' | 'new';

export interface ListPage {
	key: string;
	title: string | null;
	type: MediaType;
	sorts: boolean;
	/** Jahrzehnt-Filter möglich */
	years: boolean;
	ranked: boolean;
	page: number;
	totalPages: number;
	results: TitleSummary[];
}

export function getLists(): Promise<{ groups: ListGroup[] }> {
	return pb.send('/api/wsww/lists', { query: { lang: i18n.locale }, requestKey: null });
}

export type ListDecade = '2020' | '2010' | '2000' | '1990' | '1980' | 'old';

export function getListPage(key: string, page: number, sort: ListSort, decades: ListDecade[] = []): Promise<ListPage> {
	return pb.send(`/api/wsww/lists/${encodeURIComponent(key)}`, {
		query: { page, sort: sort === 'known' ? '' : sort, decade: decades.join(','), lang: i18n.locale },
		requestKey: null
	});
}

export function searchCollections(q: string, signal?: AbortSignal): Promise<{ results: { key: string; title: string; poster: string | null }[] }> {
	return pb.send('/api/wsww/collections', { method: 'POST', body: { q, lang: i18n.locale }, requestKey: null, signal });
}
