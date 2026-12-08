// Kartenstapel fürs Nachtragen per Wischen (Issue #5).
// Mischt bekannte und aktuelle Filme/Serien; nach einer guten Bewertung (ab 7) kommen ähnliche Titel nach vorn.
import { getDeck, getSimilar, type DeckSource, type TitleSummary } from '#lib/tmdb.ts';
import { library, type LibraryStatus } from '#lib/library.svelte.ts';

/** Was eine Wischgeste bedeutet; skip = „kenne ich nicht“ (nichts speichern) */
export type SwipeAction = LibraryStatus | 'skip';

interface HistoryItem {
	card: TitleSummary;
	action: SwipeAction;
	/** Bestand vor der Geste, damit Rückgängig sauber wiederherstellt */
	previous: { status: LibraryStatus; rating: number } | null;
}

const SKIP_KEY = 'wsww.deckSkipped';
const ORDER: DeckSource[] = ['known-movie', 'known-tv', 'known-movie', 'popular-movie', 'known-tv', 'popular-tv'];
const MAX_SKIPPED = 1500;

const id = (c: { type: string; id: number }) => `${c.type}:${c.id}`;

function readSkipped(): Set<string> {
	try {
		return new Set(JSON.parse(localStorage.getItem(SKIP_KEY) || '[]'));
	} catch {
		return new Set();
	}
}

let queue = $state<TitleSummary[]>([]);
let history = $state<HistoryItem[]>([]);
let loading = $state(false);
let exhausted = $state(false);
let added = $state(0);

const skipped = readSkipped();
const queued = new Set<string>();
const pages: Record<DeckSource, number> = { 'known-movie': 0, 'known-tv': 0, 'popular-movie': 0, 'popular-tv': 0 };
const done: Record<DeckSource, boolean> = { 'known-movie': false, 'known-tv': false, 'popular-movie': false, 'popular-tv': false };
let turn = 0;

function saveSkipped() {
	const list = [...skipped].slice(-MAX_SKIPPED);
	localStorage.setItem(SKIP_KEY, JSON.stringify(list));
}

/** Schon bekannt? (Bibliothek, übersprungen oder schon im Stapel) */
function known(c: TitleSummary) {
	return !!library.get(c.type, c.id) || skipped.has(id(c)) || queued.has(id(c));
}

function enqueue(cards: TitleSummary[], atFront = false) {
	const fresh = cards.filter((c) => !known(c));
	fresh.forEach((c) => queued.add(id(c)));
	if (atFront) {
		// hinter die aktuelle Karte, leicht verteilt
		const next = [...queue];
		fresh.forEach((c, i) => next.splice(Math.min(next.length, 1 + i * 2), 0, c));
		queue = next;
	} else {
		queue = [...queue, ...fresh];
	}
	return fresh.length;
}

async function refill() {
	if (loading || exhausted) return;
	loading = true;
	try {
		let tries = 0;
		while (queue.length < 12 && tries < 8) {
			tries++;
			const available = ORDER.filter((s) => !done[s]);
			if (!available.length) {
				exhausted = true;
				break;
			}
			const source = available[turn++ % available.length];
			pages[source]++;
			const res = await getDeck(source, pages[source]);
			if (res.page >= res.totalPages || pages[source] >= 50) done[source] = true;
			enqueue(res.results);
		}
	} finally {
		loading = false;
	}
}

export const deck = {
	get current(): TitleSummary | undefined {
		return queue[0];
	},
	get upcoming(): TitleSummary[] {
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
	/** in dieser Sitzung eingetragene Titel */
	get added() {
		return added;
	},

	async start() {
		await library.load();
		// Bibliothek kann sich seit dem letzten Mal geändert haben
		queue = queue.filter((c) => !library.get(c.type, c.id));
		await refill();
	},

	/** Geste ausführen. Für „gesehen“ kann die Bewertung danach mit rate() nachgereicht werden. */
	async swipe(action: SwipeAction) {
		const card = queue[0];
		if (!card) return;
		const existing = library.get(card.type, card.id);
		history = [
			...history.slice(-30),
			{ card, action, previous: existing ? { status: existing.status, rating: existing.rating } : null }
		];
		queue = queue.slice(1);

		if (action === 'skip') {
			skipped.add(id(card));
			saveSkipped();
		} else {
			added++;
			await library.set(
				{ id: card.id, type: card.type, title: card.title, poster: card.poster, year: card.year },
				action
			);
		}
		if (queue.length < 8) refill();
		return card;
	},

	/** Bewertung zur zuletzt als gesehen gewischten Karte; ab 7 kommen Ähnliche nach vorn */
	async rate(card: TitleSummary, rating: number) {
		await library.set({ id: card.id, type: card.type, title: card.title, poster: card.poster, year: card.year }, 'seen', {
			rating
		});
		if (rating >= 7) {
			try {
				const res = await getSimilar(card.type, card.id);
				enqueue(res.results.slice(0, 6), true);
			} catch {
				/* ohne Ähnliche weiter */
			}
		}
	},

	async undo() {
		const last = history[history.length - 1];
		if (!last) return;
		history = history.slice(0, -1);
		const { card, action, previous } = last;
		if (action === 'skip') {
			skipped.delete(id(card));
			saveSkipped();
		} else {
			added = Math.max(0, added - 1);
			if (previous) {
				await library.set(
					{ id: card.id, type: card.type, title: card.title, poster: card.poster, year: card.year },
					previous.status,
					{ rating: previous.rating || null }
				);
			} else {
				await library.remove(card.type, card.id);
			}
		}
		queue = [card, ...queue];
	},

	/** Abmelden bzw. neue Sitzung */
	reset() {
		queue = [];
		history = [];
		added = 0;
		exhausted = false;
		queued.clear();
		turn = 0;
		for (const s of ORDER) {
			pages[s] = 0;
			done[s] = false;
		}
	}
};
