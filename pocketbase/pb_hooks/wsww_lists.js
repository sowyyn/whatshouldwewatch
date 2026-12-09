/// <reference path="../pb_data/types.d.ts" />
// Listen zum Durchscrollen: Studios, Top-Listen nach Genre, Filmreihen, Themen, Sender.
// Alles feste Abfragen an TMDB (Discover, Collections, Trending); die Auswahl steht hier.

const NOISE = '10767,10763,10764,10766'; // Talkshows, Nachrichten, Reality, Soaps

// Genre-Namen für die Top-Listen (Schlüssel wie GENRES in wsww_tmdb.js)
const GENRE_NAMES = {
	action: ['Action', 'Action'],
	adventure: ['Abenteuer', 'Adventure'],
	comedy: ['Komödie', 'Comedy'],
	drama: ['Drama', 'Drama'],
	crime: ['Krimi', 'Crime'],
	thriller: ['Thriller', 'Thriller'],
	horror: ['Horror', 'Horror'],
	scifi: ['Science-Fiction', 'Sci-Fi'],
	fantasy: ['Fantasy', 'Fantasy'],
	romance: ['Romantik', 'Romance'],
	animation: ['Animation', 'Animation'],
	anime: ['Anime', 'Anime'],
	documentary: ['Doku', 'Documentary'],
	family: ['Familie', 'Family'],
	mystery: ['Mystery', 'Mystery'],
	history: ['Geschichte & Krieg', 'History & war']
};

// [Schlüssel, Deutsch, Englisch, Firmen-ID]
const STUDIOS = [
	['disney', 'Disney', 'Disney', 2],
	['disney-animation', 'Disney Animation', 'Disney Animation', 6125],
	['pixar', 'Pixar', 'Pixar', 3],
	['marvel', 'Marvel Studios', 'Marvel Studios', 420],
	['lucasfilm', 'Lucasfilm', 'Lucasfilm', 1],
	['dreamworks', 'DreamWorks Animation', 'DreamWorks Animation', 521],
	['illumination', 'Illumination', 'Illumination', 6704],
	['ghibli', 'Studio Ghibli', 'Studio Ghibli', 10342],
	['a24', 'A24', 'A24', 41077],
	['blumhouse', 'Blumhouse (Horror)', 'Blumhouse (horror)', 3172],
	['laika', 'Laika', 'Laika', 11537],
	['aardman', 'Aardman', 'Aardman', 297]
];

// [Schlüssel, Name, Sender-ID]
const NETWORKS = [
	['netflix', 'Netflix', 213],
	['hbo', 'HBO', 49],
	['disneyplus', 'Disney+', 2739],
	['appletv', 'Apple TV+', 2552],
	['prime', 'Prime Video', 1024],
	['amc', 'AMC', 174],
	['fx', 'FX', 88]
];

// [Schlüssel, Deutsch, Englisch, Schlagwort-ID, nur Filme?]
const THEMES = [
	['christmas', 'Weihnachten', 'Christmas', 207317],
	['superhero', 'Superhelden', 'Superheroes', 9715],
	['zombie', 'Zombies', 'Zombies', 12377],
	['vampire', 'Vampire', 'Vampires', 3133],
	['heist', 'Raubzüge & Heists', 'Heists', 10051],
	['timetravel', 'Zeitreisen', 'Time travel', 4379],
	['dystopia', 'Dystopien', 'Dystopias', 4565],
	['postapocalypse', 'Endzeit', 'Post-apocalyptic', 4458],
	['space', 'Weltraum', 'Space', 9882],
	['survival', 'Überleben', 'Survival', 10349],
	['serialkiller', 'Serienmörder', 'Serial killers', 10714],
	['truestory', 'Nach wahren Begebenheiten', 'Based on a true story', 9672],
	['novel', 'Nach einem Buch', 'Based on a book', 818],
	['comingofage', 'Erwachsenwerden', 'Coming of age', 10683],
	['highschool', 'Highschool', 'High school', 6270],
	['spy', 'Agenten', 'Spies', 470],
	['martialarts', 'Kampfkunst', 'Martial arts', 779],
	['revenge', 'Rache', 'Revenge', 9748],
	['sport', 'Sport', 'Sports', 6075],
	['cyberpunk', 'Cyberpunk', 'Cyberpunk', 12190]
];

// [Collection-ID, Deutsch, Englisch] – Filmreihen in Erscheinungsreihenfolge
const COLLECTIONS = [
	[119, 'Der Herr der Ringe', 'The Lord of the Rings'],
	[121938, 'Der Hobbit', 'The Hobbit'],
	[1241, 'Harry Potter', 'Harry Potter'],
	[10, 'Star Wars', 'Star Wars'],
	[86311, 'Avengers', 'The Avengers'],
	[263, 'The Dark Knight', 'The Dark Knight'],
	[295, 'Fluch der Karibik', 'Pirates of the Caribbean'],
	[9485, 'Fast & Furious', 'Fast & Furious'],
	[84, 'Indiana Jones', 'Indiana Jones'],
	[264, 'Zurück in die Zukunft', 'Back to the Future'],
	[328, 'Jurassic Park', 'Jurassic Park'],
	[2344, 'Matrix', 'The Matrix'],
	[404609, 'John Wick', 'John Wick'],
	[87359, 'Mission: Impossible', 'Mission: Impossible'],
	[645, 'James Bond', 'James Bond'],
	[131635, 'Die Tribute von Panem', 'The Hunger Games'],
	[726871, 'Dune', 'Dune'],
	[8091, 'Alien', 'Alien'],
	[528, 'Terminator', 'The Terminator'],
	[10194, 'Toy Story', 'Toy Story'],
	[2150, 'Shrek', 'Shrek'],
	[89137, 'Drachenzähmen leicht gemacht', 'How to Train Your Dragon'],
	[8354, 'Ice Age', 'Ice Age'],
	[86066, 'Ich – Einfach unverbesserlich', 'Despicable Me'],
	[33514, 'Twilight', 'Twilight'],
	[1575, 'Rocky', 'Rocky'],
	[1570, 'Stirb langsam', 'Die Hard'],
	[86119, 'Hangover', 'The Hangover'],
	[313086, 'Conjuring-Universum', 'The Conjuring Universe']
];

// Top-Listen: frische Titel haben anfangs oft aufgeblähte Wertungen (Fans stimmen zuerst ab) –
// deshalb erst, wenn sie mindestens neun Monate draußen sind
function settled(type, params) {
	const cutoff = new Date(Date.now() - 270 * 86400000).toISOString().slice(0, 10);
	params[type === 'movie' ? 'primary_release_date.lte' : 'first_air_date.lte'] = cutoff;
	return params;
}

function discover(type, params, sorts) {
	const base = { include_adult: 'false' };
	if (type === 'tv') base.without_genres = NOISE;
	return { kind: 'discover', type, params: Object.assign(base, params), sorts: sorts !== false };
}

/** Alle Listen: Schlüssel → { group, de, en, type, cap (Seiten), source } */
function catalogue() {
	const lists = {};
	const add = (key, group, de, en, src, cap) => (lists[key] = Object.assign({ key, group, de, en, cap: cap || 25 }, src));

	// Top-Listen
	add('top-movies', 'top', 'Top 200 Filme', 'Top 200 movies', discover('movie', settled('movie', { sort_by: 'vote_average.desc', 'vote_count.gte': '3000' }), false), 10);
	add('top-series', 'top', 'Top 100 Serien', 'Top 100 series', discover('tv', settled('tv', { sort_by: 'vote_average.desc', 'vote_count.gte': '800' }), false), 5);
	add('trending-movies', 'top', 'Diese Woche angesagt: Filme', 'Trending movies this week', { kind: 'trending', type: 'movie' }, 5);
	add('trending-series', 'top', 'Diese Woche angesagt: Serien', 'Trending series this week', { kind: 'trending', type: 'tv' }, 5);
	add('most-seen-movies', 'top', 'Die bekanntesten Filme', 'The most-watched movies', discover('movie', { sort_by: 'vote_count.desc' }, false));
	add('trash', 'top', 'Kult-Trash', 'Cult trash', discover('movie', { sort_by: 'vote_count.desc', 'vote_average.lte': '6.2', 'vote_count.gte': '1500' }, false), 10);
	add('german-movies', 'top', 'Deutsche Filme', 'German movies', discover('movie', { sort_by: 'vote_count.desc', with_original_language: 'de', 'vote_count.gte': '50' }));
	add('german-series', 'top', 'Deutsche Serien', 'German series', discover('tv', { sort_by: 'vote_count.desc', with_original_language: 'de', 'vote_count.gte': '20' }));
	add('kdrama', 'top', 'K-Dramen', 'K-dramas', discover('tv', { sort_by: 'vote_count.desc', with_original_language: 'ko', with_genres: '18', 'vote_count.gte': '50' }));

	// Top 100 je Genre
	const tmdb = require(`${__hooks}/wsww_tmdb.js`);
	Object.keys(GENRE_NAMES).forEach((g) => {
		const def = tmdb.GENRES[g];
		[
			['movie', 'Filme', 'movies', '1500'],
			['tv', 'Serien', 'series', '300']
		].forEach(([type, de, en, votes]) => {
			if (!def || !def[type]) return;
			const params = { sort_by: 'vote_average.desc', with_genres: String(def[type]), 'vote_count.gte': votes };
			if (def.language) {
				params.with_original_language = def.language;
				params['vote_count.gte'] = type === 'movie' ? '300' : '100';
			}
			if (g === 'documentary') params['vote_count.gte'] = type === 'movie' ? '300' : '50';
			add(`top-${g}-${type}`, 'genre', `Top 100 ${GENRE_NAMES[g][0]}: ${de}`, `Top 100 ${GENRE_NAMES[g][1]} ${en}`, discover(type, settled(type, params), false), 5);
		});
	});

	STUDIOS.forEach(([key, de, en, id]) => add(`studio-${key}`, 'studio', de, en, discover('movie', { sort_by: 'vote_count.desc', with_companies: String(id) })));
	NETWORKS.forEach(([key, name, id]) => add(`network-${key}`, 'network', name, name, discover('tv', { sort_by: 'vote_count.desc', with_networks: String(id) })));
	COLLECTIONS.forEach(([id, de, en]) => add(`collection-${id}`, 'collection', de, en, { kind: 'collection', type: 'movie', id }, 1));
	THEMES.forEach(([key, de, en, id]) => add(`theme-${key}`, 'theme', de, en, discover('movie', { sort_by: 'vote_count.desc', with_keywords: String(id), 'vote_count.gte': '100' })));
	return lists;
}

const GROUPS = [
	['top', 'Top-Listen', 'Top lists'],
	['genre', 'Top 100 nach Genre', 'Top 100 by genre'],
	['studio', 'Studios', 'Studios'],
	['collection', 'Filmreihen', 'Film series'],
	['theme', 'Themen', 'Themes'],
	['network', 'Serien von Sendern und Diensten', 'Series by network']
];

// Sortierung, die man bei Studios, Sendern und Themen wählen kann
function sortParams(type, sort) {
	const today = new Date().toISOString().slice(0, 10);
	if (sort === 'best') return { sort_by: 'vote_average.desc', 'vote_count.gte': type === 'movie' ? '300' : '100' };
	if (sort === 'new') {
		return type === 'movie'
			? { sort_by: 'primary_release_date.desc', 'primary_release_date.lte': today, 'vote_count.gte': '20' }
			: { sort_by: 'first_air_date.desc', 'first_air_date.lte': today, 'vote_count.gte': '10' };
	}
	return {};
}

// Jahrzehnt-Filter: mehrere möglich, z. B. '1980,1990,2010' ('old' = vor 1980).
// Aneinandergrenzende Jahrzehnte werden ein Zeitraum; TMDB kennt pro Abfrage nur einen.
const DECADES = ['old', '1980', '1990', '2000', '2010', '2020']; // zeitlich geordnet
function decadeRanges(value) {
	const chosen = DECADES.filter((d) => String(value || '').split(',').indexOf(d) !== -1);
	if (!chosen.length || chosen.length === DECADES.length) return [null]; // alle = kein Filter
	const ranges = [];
	chosen.forEach((d) => {
		const i = DECADES.indexOf(d);
		const last = ranges[ranges.length - 1];
		if (last && last.end === i - 1) last.end = i;
		else ranges.push({ start: i, end: i });
	});
	return ranges.map((r) => {
		const first = DECADES[r.start];
		const lastD = DECADES[r.end];
		return {
			from: first === 'old' ? null : `${first}-01-01`,
			to: lastD === 'old' ? '1979-12-31' : `${Number(lastD) + 9}-12-31`,
			// nur alte Jahrzehnte: weniger Stimmen damals, Schwelle halbieren
			old: lastD === 'old' || lastD === '1980'
		};
	});
}
function rangeParams(def, range, params) {
	if (!range) return params;
	const gte = def.type === 'movie' ? 'primary_release_date.gte' : 'first_air_date.gte';
	const lte = def.type === 'movie' ? 'primary_release_date.lte' : 'first_air_date.lte';
	if (range.from) params[gte] = range.from;
	// eine schon gesetzte, frühere Grenze (z. B. „mindestens neun Monate draußen“) bleibt
	if (!params[lte] || params[lte] > range.to) params[lte] = range.to;
	if (range.old && params['vote_count.gte']) params['vote_count.gte'] = String(Math.round(Number(params['vote_count.gte']) / 2));
	return params;
}
// Beim Zusammenführen mehrerer Zeiträume nach derselben Größe sortieren wie die Abfrage
function sortValue(sortBy, x) {
	if (/^vote_average/.test(sortBy)) return x.rating || 0;
	if (/date/.test(sortBy)) return x.year || 0;
	return x.votes || 0;
}

module.exports = {
	/** Übersicht für die Listen-Seite */
	overview(language) {
		const l = language === 'en' ? 2 : 1;
		const lists = catalogue();
		return {
			groups: GROUPS.map((g) => ({
				key: g[0],
				title: g[l],
				lists: Object.keys(lists)
					.filter((k) => lists[k].group === g[0])
					.map((k) => ({ key: k, title: l === 2 ? lists[k].en : lists[k].de, type: lists[k].type, sorts: !!lists[k].sorts }))
			}))
		};
	},

	/** Eine Seite einer Liste; Filmreihen kommen auf einmal */
	page(key, language, page, sort, decade) {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const lc = tmdb.lang(language);
		const l = tmdb.LANGS[lc];
		let def = catalogue()[key];
		// beliebige Filmreihe aus der Suche
		const m = /^collection-(\d{1,9})$/.exec(String(key));
		if (!def && m) def = { key, kind: 'collection', type: 'movie', id: Number(m[1]), cap: 1 };
		if (!def) throw new NotFoundError('list_not_found');
		const title = def.de ? (lc === 'en' ? def.en : def.de) : null;
		const p = Math.max(1, Math.min(def.cap, Number(page) || 1));

		if (def.kind === 'collection') {
			const data = tmdb.get(`/collection/${def.id}`, { language: l });
			const parts = (data.parts || [])
				.map((x) => tmdb.summary(x, 'movie'))
				.sort((a, b) => (a.year || 9999) - (b.year || 9999));
			return { key, title: title || data.name, type: 'movie', sorts: false, years: false, ranked: false, page: 1, totalPages: 1, results: parts };
		}

		let results;
		let total;
		if (def.kind === 'trending') {
			const data = tmdb.get(`/trending/${def.type}/week`, { language: l, page: p });
			results = data.results || [];
			total = data.total_pages || 0;
		} else {
			const base = Object.assign({}, def.params, def.sorts ? sortParams(def.type, sort) : {}, { language: l, page: p });
			const ranges = decadeRanges(decade);
			// je Zeitraum dieselbe Seite holen und zusammenführen
			const pages = ranges.map((r) => {
				const params = rangeParams(def, r, Object.assign({}, base));
				try {
					return tmdb.get(`/discover/${def.type}`, params);
				} catch (err) {
					if (ranges.length === 1) throw err;
					return { results: [], total_pages: 0 };
				}
			});
			results = [];
			pages.forEach((d) => (results = results.concat(d.results || [])));
			total = Math.max.apply(null, pages.map((d) => d.total_pages || 0));
			if (ranges.length > 1) {
				const by = base.sort_by || '';
				const summaries = results.map((x) => tmdb.summary(x, def.type));
				summaries.sort((a, b) => sortValue(by, b) - sortValue(by, a));
				return this.result(key, title, def, p, total, summaries);
			}
		}
		return this.result(key, title, def, p, total, results.map((x) => tmdb.summary(x, def.type)));
	},

	result(key, title, def, page, total, summaries) {
		return {
			key,
			title,
			type: def.type,
			sorts: !!def.sorts,
			years: def.kind === 'discover',
			// Top-Listen zeigen den Platz
			ranked: /^top-/.test(key),
			page,
			totalPages: Math.min(def.cap, total),
			results: summaries.filter((x) => !x.noise)
		};
	},

	/** Filmreihen suchen (TMDB-Collections) */
	searchCollections(q, language) {
		const tmdb = require(`${__hooks}/wsww_tmdb.js`);
		const data = tmdb.get('/search/collection', { query: q, language: tmdb.LANGS[tmdb.lang(language)] });
		return {
			results: (data.results || []).slice(0, 12).map((c) => ({ key: `collection-${c.id}`, title: c.name, poster: c.poster_path || null }))
		};
	},

	/** Für den Prüfbefehl: alle Schlüssel */
	keys() {
		return Object.keys(catalogue());
	}
};
