// Kartenstapel fürs Nachtragen per Wischen (Issue #5, überarbeitet für mehr Abwechslung).
//
// - Quellen: bekannteste Filme/Serien insgesamt, aktuell beliebte, und die bekanntesten je Genre
//   (Lieblingsgenres doppelt so oft). Mehrere Quellen werden Karte für Karte gemischt.
// - Aufwärmphase: in den ersten WARMUP Karten keine „ähnlichen Titel“, nur die breite Mischung.
// - Danach lernt der Stapel sanft: ab 8/10 höchstens 2 ähnliche Titel, zufällig verteilt,
//   und nie in Ketten (ein selbst nachgeschobener Titel schiebt keine weiteren nach).
import { GENRES, getDeck, getSimilar, type DeckSource, type TitleSummary } from '#lib/tmdb.ts';
import { library, type LibraryStatus } from '#lib/library.svelte.ts';

/** Was eine Wischgeste bedeutet; skip = „kenne ich nicht“ (nichts speichern) */
export type SwipeAction = LibraryStatus | 'skip';

interface Card extends TitleSummary {
	/** kam über „ähnliche Titel“ in den Stapel */
	fromSimilar?: boolean;
}

interface HistoryItem {
	card: Card;
	action: SwipeAction;
	/** Bestand vor der Geste, damit Rückgängig sauber wiederherstellt */
	previous: { status: LibraryStatus; rating: number } | null;
	/** laufendes Speichern; Rückgängig wartet darauf */
	saving?: Promise<unknown>;
}

const SKIP_KEY = 'wsww.deckSkipped';
const MAX_SKIPPED = 1500;
const WARMUP = 25;
const SIMILAR_MIN_RATING = 8;
const SIMILAR_PER_TITLE = 2;
/** höchstens so viele nachgeschobene Titel unter den nächsten 12 Karten */
const SIMILAR_MAX_NEARBY = 3;

const keyOf = (c: { type: string; id: number }) => `${c.type}:${c.id}`;

function readSkipped(): Set<string> {
	try {
		return new Set(JSON.parse(localStorage.getItem(SKIP_KEY) || '[]'));
	} catch {
		return new Set();
	}
}

function shuffle<T>(list: T[]): T[] {
	const a = [...list];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

let queue = $state<Card[]>([]);
let history = $state<HistoryItem[]>([]);
let loading = $state(false);
let exhausted = $state(false);
let added = $state(0);
let swipes = 0;

const skipped = readSkipped();
const queued = new Set<string>();
const pages = new Map<DeckSource, number>();
const done = new Set<DeckSource>();
let rotation: DeckSource[] = [];
let turn = 0;
let favourites: string[] = [];
/** „weniger davon“: diese Genres kommen nicht als eigene Quelle, und ihre Titel werden aussortiert */
let fewer: string[] = [];

/** Reihenfolge der Quellen: alle Genres (Lieblinge doppelt) zwischen den allgemeinen Listen, gemischt */
function buildRotation() {
	const genreSources: DeckSource[] = [];
	for (const g of GENRES) {
		const weight = fewer.includes(g.key) ? 0 : favourites.includes(g.key) ? 2 : 1;
		for (let i = 0; i < weight; i++) {
			genreSources.push(`genre:${g.key}:movie`);
			if (g.tv) genreSources.push(`genre:${g.key}:tv`);
		}
	}
	// „known-movie“ nur einmal pro Runde: die meistbewerteten Filme sind stark von großen Franchises geprägt
	// Die Top-500-Filme (bestbewertet bzw. meistbewertet) kommen am häufigsten dran
	const general: DeckSource[] = ['known-movie', 'top-movie', 'known-tv', 'trash-movie', 'top-tv', 'popular-movie', 'top-movie', 'known-movie', 'popular-tv'];
	const genres = shuffle(genreSources);
	// abwechselnd: allgemein, Genre, allgemein, Genre … (die Hälfte der Quellen sind die großen Listen)
	const out: DeckSource[] = [];
	let gi = 0;
	let ai = 0;
	while (gi < genres.length) {
		out.push(general[ai++ % general.length]);
		out.push(genres[gi++]);
	}
	rotation = out;
	turn = 0;
}

function saveSkipped() {
	localStorage.setItem(SKIP_KEY, JSON.stringify([...skipped].slice(-MAX_SKIPPED)));
}

/** Schon bekannt? (Bibliothek, übersprungen oder schon im Stapel) */
function known(c: TitleSummary) {
	return !!library.get(c.type, c.id) || skipped.has(keyOf(c)) || queued.has(keyOf(c));
}

function nextSources(n: number): DeckSource[] {
	const picked: DeckSource[] = [];
	let guard = 0;
	while (picked.length < n && guard++ < rotation.length * 2) {
		const s = rotation[turn++ % rotation.length];
		if (!done.has(s) && !picked.includes(s)) picked.push(s);
	}
	return picked;
}

async function refill() {
	if (loading || exhausted) return;
	if (!rotation.length) buildRotation();
	loading = true;
	try {
		// Wer schon viel eingetragen oder übersprungen hat, für den sind die ersten Seiten oft komplett bekannt.
		// Dann weiterblättern, bis wenigstens ein paar Karten da sind (sonst bliebe der Stapel leer).
		let tries = 0;
		while (queue.length < 15 && (tries < 4 || (queue.length < 5 && tries < 20))) {
			tries++;
			const sources = nextSources(5);
			if (!sources.length) {
				exhausted = true;
				break;
			}
			const results = await Promise.all(
				sources.map(async (source) => {
					const page = (pages.get(source) ?? 0) + 1;
					pages.set(source, page);
					try {
						const res = await getDeck(source, page);
						if (res.page >= res.totalPages || page >= 25) done.add(source);
						// je Quelle nur ein paar Karten, damit sich die Quellen abwechseln
						return shuffle(res.results.filter((c) => !known(c) && !(c.genres ?? []).some((g) => fewer.includes(g)))).slice(0, 4);
					} catch {
						done.add(source);
						return [];
					}
				})
			);
			// Karte für Karte mischen: A1, B1, C1, D1, A2, B2 …
			const mixed: Card[] = [];
			for (let i = 0; i < 4; i++) for (const list of results) if (list[i] && !known(list[i])) mixed.push(list[i]);
			const fresh = mixed.filter((c, i, all) => all.findIndex((x) => keyOf(x) === keyOf(c)) === i);
			fresh.forEach((c) => queued.add(keyOf(c)));
			queue = [...queue, ...fresh];
		}
	} finally {
		loading = false;
	}
}

/** Ähnliche Titel zufällig zwischen die nächsten Karten streuen (nicht direkt als nächste) */
function sprinkle(cards: Card[]) {
	const next = [...queue];
	const nearby = next.slice(0, 12).filter((c) => c.fromSimilar).length;
	const room = Math.max(0, SIMILAR_MAX_NEARBY - nearby);
	for (const c of cards.slice(0, room)) {
		queued.add(keyOf(c));
		const pos = Math.min(next.length, 3 + Math.floor(Math.random() * 9));
		next.splice(pos, 0, { ...c, fromSimilar: true });
	}
	queue = next;
}

export const deck = {
	get current(): Card | undefined {
		return queue[0];
	},
	get upcoming(): Card[] {
		return queue.slice(1, 3);
	},
	get loading() {
		return loading;
	},
	get exhausted() {
		return exhausted && queue.length === 0;
	},
	get canUndo() {
		return history.length > 0;
	},
	/** in dieser Sitzung gewischte Karten, neueste zuerst (zum Durchgehen am Ende) */
	get reviewed(): { card: Card; action: SwipeAction }[] {
		return history.map((h) => ({ card: h.card, action: h.action })).reverse();
	},
	/** in dieser Sitzung eingetragene Titel */
	get added() {
		return added;
	},

	/** Lieblingsgenres setzen (Schlüssel aus GENRES); baut die Reihenfolge der Quellen neu */
	setFavourites(keys: string[], less: string[] = fewer) {
		favourites = keys;
		fewer = less;
		buildRotation();
	},

	async start(favouriteGenres: string[] = [], lessGenres: string[] = []) {
		await library.load();
		if (favouriteGenres.join() !== favourites.join() || lessGenres.join() !== fewer.join() || !rotation.length)
			this.setFavourites(favouriteGenres, lessGenres);
		queue = queue.filter((c) => !library.get(c.type, c.id));
		await refill();
	},

	/** Geste ausführen. Für „gesehen“ kann die Bewertung danach mit rate() nachgereicht werden. */
	async swipe(action: SwipeAction) {
		const card = queue[0];
		if (!card) return;
		const existing = library.get(card.type, card.id);
		const item: HistoryItem = { card, action, previous: existing ? { status: existing.status, rating: existing.rating } : null };
		history = [...history.slice(-200), item];
		queue = queue.slice(1);
		swipes++;

		if (action === 'skip') {
			skipped.add(keyOf(card));
			saveSkipped();
		} else {
			added++;
			item.saving = library.set({ id: card.id, type: card.type, title: card.title, poster: card.poster, year: card.year }, action);
			await item.saving;
		}
		if (queue.length < 10) refill();
		return card;
	},

	/** Bewertung zur zuletzt als gesehen gewischten Karte; nach der Aufwärmphase ab 8/10 kommen Ähnliche dazu */
	async rate(card: Card, rating: number) {
		await library.set({ id: card.id, type: card.type, title: card.title, poster: card.poster, year: card.year }, 'seen', {
			rating
		});
		if (swipes < WARMUP || rating < SIMILAR_MIN_RATING || card.fromSimilar) return;
		try {
			const res = await getSimilar(card.type, card.id);
			const fresh = shuffle(res.results.filter((c) => !known(c)).slice(0, 8)).slice(0, SIMILAR_PER_TITLE);
			sprinkle(fresh);
		} catch {
			/* ohne Ähnliche weiter */
		}
	},

	/** Beim Durchgehen: Entscheidung zu einer schon gewischten Karte ändern */
	async change(card: Card, action: SwipeAction) {
		const i = history.findIndex((h) => keyOf(h.card) === keyOf(card));
		if (i === -1 || history[i].action === action) return;
		const before = history[i].action;
		const ref = { id: card.id, type: card.type, title: card.title, poster: card.poster, year: card.year };
		if (action === 'skip') {
			await library.remove(card.type, card.id);
			skipped.add(keyOf(card));
		} else {
			await library.set(ref, action);
			skipped.delete(keyOf(card));
		}
		saveSkipped();
		if (before === 'skip' && action !== 'skip') added++;
		if (before !== 'skip' && action === 'skip') added = Math.max(0, added - 1);
		history = history.map((h, j) => (j === i ? { ...h, action } : h));
	},

	async undo() {
		const last = history[history.length - 1];
		if (!last) return;
		history = history.slice(0, -1);
		swipes = Math.max(0, swipes - 1);
		const { card, action, previous } = last;
		// erst fertig speichern lassen, sonst findet das Rückgängigmachen den Eintrag noch nicht
		await last.saving?.catch(() => {});
		if (action === 'skip') {
			skipped.delete(keyOf(card));
			saveSkipped();
		} else {
			added = Math.max(0, added - 1);
			if (previous) {
				await library.set({ id: card.id, type: card.type, title: card.title, poster: card.poster, year: card.year }, previous.status, {
					rating: previous.rating || null
				});
			} else {
				await library.remove(card.type, card.id);
			}
		}
		queue = [card, ...queue];
	},

	/** Nachladen von Hand (falls der Stapel trotz allem leer geblieben ist) */
	more() {
		return refill();
	},

	/** Abmelden bzw. neue Sitzung */
	reset() {
		queue = [];
		history = [];
		added = 0;
		swipes = 0;
		exhausted = false;
		queued.clear();
		pages.clear();
		done.clear();
		rotation = [];
		turn = 0;
	}
};
