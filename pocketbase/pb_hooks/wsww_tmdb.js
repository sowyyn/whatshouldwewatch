// TMDB-Anbindung (Issues #3, #14). Wird in den Handlern per require(`${__hooks}/wsww_tmdb.js`) geladen.
// Der Schlüssel bleibt auf dem Server (Umgebungsvariable TMDB_API_TOKEN).

const API = 'https://api.themoviedb.org/3';
const MAX_AGE_DAYS = 7; // danach neu laden; TMDB erlaubt höchstens 6 Monate
const LANGS = { de: 'de-DE', en: 'en-US' };
// Erhöhen, wenn sich die Form der gespeicherten Daten ändert: ältere Einträge werden dann neu geladen
const DATA_VERSION = 5;
// Talkshow, Nachrichten, Reality: bei Personen ausblenden
// Talkshow (Late Night), Nachrichten, Reality, Soap: nie in Stapel, Empfehlungen und Personenseiten
const NOISE_GENRES = [10767, 10763, 10764, 10766];

function isNoise(item) {
	return (item.genre_ids || (item.genres || []).map((g) => g.id)).some((g) => NOISE_GENRES.indexOf(g) !== -1);
}

/** Bekannter Trash: viele Stimmen, schwache, aber nicht völlig unterirdische Wertung */
function isTrash(item) {
	const r = item.rating || 0;
	return !item.noise && (item.votes || 0) >= 1000 && r >= 4 && r < 6.5;
}

/** Wie bekannt ein Titel ist: 1000 Stimmen = 1, 10.000 = 2, 100.000 = 3 */
function popularity(item) {
	return Math.max(0.2, Math.log10(Math.max(1, item.votes || 0)) - 2);
}

/**
 * Maßstab einer Person: z(r) sagt, wie weit eine Bewertung über (+) oder unter (−) dem eigenen
 * Durchschnitt liegt, gemessen an der eigenen Streuung. Bei wenigen Bewertungen wird ein üblicher
 * Maßstab (Schnitt 7, Streuung 1,5) beigemischt, damit drei Bewertungen nicht alles bestimmen.
 */
function ratingScale(ratings) {
	const list = (ratings || []).filter((r) => r > 0);
	const n = list.length;
	const prior = 15;
	const mean0 = n ? list.reduce((a, b) => a + b, 0) / n : 7;
	const sd0 = n > 1 ? Math.sqrt(list.reduce((a, b) => a + (b - mean0) * (b - mean0), 0) / (n - 1)) : 1.5;
	const mean = (n * mean0 + prior * 7) / (n + prior);
	const sd = Math.max(1, (n * sd0 + prior * 1.5) / (n + prior));
	return { mean, sd, z: (r) => (r - mean) / sd };
}

/**
 * Taugt ein Titel als Empfehlung? Genug Stimmen, ordentliche Bewertung, und je älter, desto besser
 * muss er sein: vor 1990 nur ab 8, vor 2005 ab 7,2, sonst ab 6,5.
 */
function goodEnough(item) {
	if (item.noise) return false;
	const rating = item.rating || 0;
	if (item.votes < (item.type === 'tv' ? 200 : 400) || rating < 6.5) return false;
	const y = item.year || 0;
	if (y && y < 1990) return rating >= 8;
	if (y && y < 2005) return rating >= 7.2;
	return true;
}
// Genres für das Wischen: App-Schlüssel → TMDB-Genre bei Filmen bzw. Serien (null = gibt es dort nicht)
const GENRES = {
	action: { movie: 28, tv: 10759 },
	adventure: { movie: 12, tv: 10759 },
	comedy: { movie: 35, tv: 35 },
	drama: { movie: 18, tv: 18 },
	crime: { movie: 80, tv: 80 },
	thriller: { movie: 53, tv: 9648 },
	horror: { movie: 27, tv: null },
	scifi: { movie: 878, tv: 10765 },
	fantasy: { movie: 14, tv: 10765 },
	romance: { movie: 10749, tv: null },
	animation: { movie: 16, tv: 16 },
	documentary: { movie: 99, tv: 99 },
	family: { movie: 10751, tv: 10751 },
	mystery: { movie: 9648, tv: 9648 },
	history: { movie: 36, tv: 10768 },
	// Anime: Animation aus Japan (TMDB hat kein eigenes Anime-Genre)
	anime: { movie: 16, tv: 16, language: 'ja' }
};

/** App-Genres eines Titels aus den TMDB-Genre-IDs und der Originalsprache */
function genreKeys(ids, type, originalLanguage) {
	return Object.keys(GENRES).filter((k) => {
		const g = GENRES[k];
		if (!g[type] || ids.indexOf(g[type]) === -1) return false;
		return !g.language || g.language === originalLanguage;
	});
}

function lang(value) {
	return value === 'en' ? 'en' : 'de';
}

function get(path, params) {
	const token = $os.getenv('TMDB_API_TOKEN');
	if (!token) throw new ApiError(503, 'tmdb_not_configured');

	const query = Object.keys(params || {})
		.filter((k) => params[k] !== undefined && params[k] !== '')
		.map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`)
		.join('&');

	const res = $http.send({
		url: `${API}${path}${query ? '?' + query : ''}`,
		method: 'GET',
		// Erkennbarer User-Agent: TMDB verbietet, die eigene Identität zu verschleiern
		headers: {
			Authorization: `Bearer ${token}`,
			Accept: 'application/json',
			'User-Agent': 'WhatShouldWeWatch/1.0 (private non-commercial app)'
		},
		timeout: 15
	});
	if (res.statusCode === 404) throw new NotFoundError('title_not_found');
	if (res.statusCode === 429) throw new TooManyRequestsError('tmdb_rate_limited');
	if (res.statusCode !== 200) throw new ApiError(502, 'tmdb_unavailable');
	return res.json;
}

function year(date) {
	return date ? Number(String(date).slice(0, 4)) || null : null;
}

/** Kurzform für Suchergebnisse und Listen */
function summary(item, typeOverride) {
	const type = typeOverride || item.media_type;
	return {
		id: item.id,
		type,
		title: type === 'tv' ? item.name : item.title,
		originalTitle: type === 'tv' ? item.original_name : item.original_title,
		year: year(type === 'tv' ? item.first_air_date : item.release_date),
		poster: item.poster_path || null,
		backdrop: item.backdrop_path || null,
		overview: item.overview || '',
		rating: item.vote_average ? Math.round(item.vote_average * 10) / 10 : null,
		votes: item.vote_count || 0,
		noise: isNoise(item),
		// App-Genres, z. B. für die Genre-Passung bei Empfehlungen
		genres: genreKeys(item.genre_ids || (item.genres || []).map((g) => g.id), type, item.original_language)
	};
}

/** Person als Suchergebnis */
function personSummary(item) {
	return {
		id: item.id,
		type: 'person',
		title: item.name,
		profile: item.profile_path || null,
		department: item.known_for_department || '',
		knownFor: (item.known_for || [])
			.map((k) => (k.media_type === 'tv' ? k.name : k.title))
			.filter(Boolean)
			.slice(0, 3)
	};
}

/** Ausführliche Form für die Detailseite */
function detail(raw, type) {
	const base = summary(raw, type);
	const credits = raw.credits || {};
	const crew = credits.crew || [];
	return Object.assign(base, {
		v: DATA_VERSION,
		imdbId: raw.imdb_id || (raw.external_ids || {}).imdb_id || null,
		tagline: raw.tagline || '',
		genres: (raw.genres || []).map((g) => g.name),
		genreKeys: genreKeys((raw.genres || []).map((g) => g.id), type, raw.original_language),
		runtime: type === 'movie' ? raw.runtime || null : null,
		episodeRuntime: type === 'tv' && raw.episode_run_time && raw.episode_run_time.length ? raw.episode_run_time[0] : null,
		seasons: type === 'tv' ? raw.number_of_seasons || null : null,
		episodes: type === 'tv' ? raw.number_of_episodes || null : null,
		status: raw.status || '',
		lastYear: type === 'tv' ? year(raw.last_air_date) : null,
		directors: (type === 'movie' ? crew.filter((c) => c.job === 'Director') : raw.created_by || [])
			.slice(0, 3)
			.map((c) => ({ id: c.id, name: c.name })),
		cast: (credits.cast || []).slice(0, 12).map((c) => ({
			id: c.id,
			name: c.name,
			character: c.character || '',
			profile: c.profile_path || null
		})),
		// Für Issue #6 („Wo läuft das?“) schon mitgespeichert
		providersDE: ((raw['watch/providers'] || {}).results || {}).DE || null
	});
}

/** Personenseite: Daten, „Bekannt für“ und Filmografie */
function personDetail(raw) {
	const combined = raw.combined_credits || {};
	const isNoise = (c) =>
		(c.genre_ids || []).some((g) => NOISE_GENRES.indexOf(g) !== -1) ||
		/^(self|himself|herself|themselves)\b/i.test(String(c.character || '').trim());

	const byKey = {};
	const add = (c, role) => {
		if (c.media_type !== 'movie' && c.media_type !== 'tv') return;
		if (isNoise(c)) return;
		const key = c.media_type + c.id;
		if (byKey[key]) {
			if (role && byKey[key].roles.indexOf(role) === -1) byKey[key].roles.push(role);
			return;
		}
		byKey[key] = Object.assign(summary(c), {
			roles: role ? [role] : [],
			episodes: c.episode_count || null,
			popularity: c.popularity || 0
		});
	};
	(combined.cast || []).forEach((c) => add(c, c.character || ''));
	(combined.crew || [])
		.filter((c) => ['Directing', 'Writing', 'Creator'].indexOf(c.department) !== -1 || c.job === 'Creator')
		.forEach((c) => add(c, c.job));

	const all = Object.keys(byKey).map((k) => byKey[k]);
	const knownFor = all
		.filter((c) => c.poster && c.votes >= 50)
		.sort((a, b) => b.votes - a.votes)
		.slice(0, 12);
	const credits = all.sort((a, b) => (b.year || 9999) - (a.year || 9999) || b.popularity - a.popularity);

	return {
		v: DATA_VERSION,
		id: raw.id,
		type: 'person',
		name: raw.name,
		profile: raw.profile_path || null,
		biography: raw.biography || '',
		birthday: raw.birthday || null,
		deathday: raw.deathday || null,
		placeOfBirth: raw.place_of_birth || '',
		department: raw.known_for_department || '',
		knownFor,
		credits
	};
}

function isFresh(pbDate) {
	if (!pbDate) return false;
	const t = new Date(String(pbDate).replace(' ', 'T')).getTime();
	return Date.now() - t < MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
}

/** Gemeinsamer Zwischenspeicher für Titel und Personen (Collection „titles“) */
function cached(app, type, id, language, load) {
	const l = lang(language);
	const dataField = `data_${l}`;
	const fetchedField = `fetched_${l}`;

	let record = null;
	try {
		record = app.findFirstRecordByFilter('titles', 'media_type = {:type} && tmdb_id = {:id}', { type, id });
	} catch (_) {
		record = null;
	}
	if (record && isFresh(record.getString(fetchedField))) {
		const raw = record.getString(dataField);
		if (raw && raw !== 'null') {
			const data = JSON.parse(raw);
			if (data.v === DATA_VERSION) return data;
		}
	}

	const result = load(l);

	const isNew = !record;
	if (isNew) {
		record = new Record(app.findCollectionByNameOrId('titles'));
		record.set('tmdb_id', id);
		record.set('media_type', type);
	}
	record.set(dataField, result);
	record.set(fetchedField, new Date().toISOString());
	try {
		app.save(record);
	} catch (err) {
		// Zwei Anfragen gleichzeitig (z. B. Titel und Bewertungen): die andere hat den Eintrag gerade angelegt
		if (!isNew) throw err;
		const existing = app.findFirstRecordByFilter('titles', 'media_type = {:type} && tmdb_id = {:id}', { type, id });
		existing.set(dataField, result);
		existing.set(fetchedField, new Date().toISOString());
		app.save(existing);
	}
	return result;
}

/** IMDb-, Rotten-Tomatoes- und Metacritic-Werte über OMDb (Schlüssel: OMDB_API_KEY) */
function omdbRatings(imdbId) {
	const key = $os.getenv('OMDB_API_KEY');
	if (!key) return null; // nicht eingerichtet: App zeigt einfach keine Werte
	const res = $http.send({
		url: `https://www.omdbapi.com/?i=${encodeURIComponent(imdbId)}&apikey=${encodeURIComponent(key)}`,
		method: 'GET',
		headers: { 'User-Agent': 'WhatShouldWeWatch/1.0 (private non-commercial app)' },
		timeout: 15
	});
	const d = res.json;
	// OMDb meldet einen ungültigen oder noch nicht aktivierten Schlüssel mit 401 und einer JSON-Fehlermeldung
	if (res.statusCode === 401 || (d && /api key/i.test(String(d.Error || '')))) {
		throw new ApiError(503, 'ratings_not_configured');
	}
	if (res.statusCode !== 200 || !d) throw new ApiError(502, 'ratings_unavailable');
	if (d.Response === 'False') {
		// Ungültiger Schlüssel ist ein Einrichtungsfehler, „nicht gefunden“ dagegen ein normales Ergebnis
		if (/api key/i.test(String(d.Error || ''))) throw new ApiError(503, 'ratings_not_configured');
		return { imdb: null, rottenTomatoes: null, metacritic: null };
	}
	const num = (v) => {
		const n = parseFloat(String(v || '').replace(/[^0-9.]/g, ''));
		return isNaN(n) ? null : n;
	};
	const rt = (d.Ratings || []).filter((r) => r.Source === 'Rotten Tomatoes')[0];
	const imdbRating = num(d.imdbRating);
	return {
		imdb: imdbRating === null ? null : { rating: imdbRating, votes: num(d.imdbVotes), id: imdbId },
		rottenTomatoes: rt ? num(rt.Value) : null,
		metacritic: num(d.Metascore)
	};
}

module.exports = {
	lang,
	LANGS,
	GENRES,
	get,
	summary,
	isNoise,
	goodEnough,
	ratingScale,

	/** App-Genres und TMDB-Bewertung eines Titels (aus dem Zwischenspeicher); bei Fehlern null */
	infoFor(app, type, id) {
		try {
			const d = this.title(app, type, id, 'de');
			return { genres: d.genreKeys || [], vote: d.rating || 0 };
		} catch (err) {
			console.log('wsww infoFor', type, id, err);
			return null;
		}
	},

	/** Bibliothekseinträge ohne Genres nachtragen (ältere Einträge); höchstens limit Stück */
	fillLibraryGenres(app, limit) {
		const missing = app.findRecordsByFilter('library', "genres = '' || genres = null", '@random', limit || 40, 0); // zufällig: dauerhaft fehlschlagende Einträge blockieren den Rest nicht
		let filled = 0;
		missing.forEach((r) => {
			const info = this.infoFor(app, r.getString('media_type'), r.getInt('tmdb_id'));
			if (!info) return;
			r.set('genres', info.genres);
			r.set('vote', info.vote);
			app.saveNoValidate(r);
			filled++;
		});
		return { checked: missing.length, filled };
	},

	/** Bewertungen aus dem Zwischenspeicher oder frisch von OMDb */
	ratings(app, type, id) {
		const detail = this.title(app, type, id, 'en');
		const empty = { imdb: null, rottenTomatoes: null, metacritic: null };
		if (!detail.imdbId) return empty;

		const record = app.findFirstRecordByFilter('titles', 'media_type = {:type} && tmdb_id = {:id}', { type, id });
		if (isFresh(record.getString('fetched_ratings'))) {
			const raw = record.getString('ratings');
			if (raw && raw !== 'null') return JSON.parse(raw);
		}
		const result = omdbRatings(detail.imdbId);
		if (!result) return empty; // ohne Schlüssel nichts speichern
		record.set('ratings', result);
		record.set('fetched_ratings', new Date().toISOString());
		app.save(record);
		return result;
	},

	search(q, language, page) {
		const data = get('/search/multi', {
			query: q,
			language: LANGS[lang(language)],
			include_adult: 'false',
			page: page || 1
		});
		return {
			page: data.page,
			totalPages: data.total_pages,
			results: (data.results || [])
				.filter((r) => r.media_type === 'movie' || r.media_type === 'tv' || (r.media_type === 'person' && r.profile_path))
				.map((r) => (r.media_type === 'person' ? personSummary(r) : summary(r)))
		};
	},

	/**
	 * Karten für das Nachtragen per Wischen (Issue #5).
	 * known-*: meistbewertete Titel (die kennt fast jeder), popular-*: was gerade läuft.
	 */
	deck(source, language, page) {
		const l = LANGS[lang(language)];
		const p = Math.max(1, Math.min(50, Number(page) || 1));
		const sources = {
			'known-movie': ['/discover/movie', { sort_by: 'vote_count.desc', include_adult: 'false' }, 'movie'],
			'known-tv': ['/discover/tv', { sort_by: 'vote_count.desc', include_adult: 'false', without_genres: '10767,10763,10764,10766' }, 'tv'],
			'popular-movie': ['/movie/popular', { region: 'DE' }, 'movie'],
			'popular-tv': ['/tv/popular', {}, 'tv'],
			// bestbewertete Titel (TMDB-Top-Liste, 25 Seiten = Top 500)
			// über Discover statt /top_rated: dort stehen auch neue Titel mit wenigen Stimmen ganz oben
			// ab 1990 und mit vielen Stimmen: sonst bestehen die ersten Seiten fast nur aus Klassikern der 50er bis 70er
			'top-movie': [
				'/discover/movie',
				{ sort_by: 'vote_average.desc', 'vote_count.gte': '8000', 'primary_release_date.gte': '1990-01-01', include_adult: 'false' },
				'movie'
			],
			// „Trash, den trotzdem alle gesehen haben“: viele Stimmen, schwache Wertung (Twilight, Transformers …)
			'trash-movie': [
				'/discover/movie',
				{ sort_by: 'vote_count.desc', 'vote_average.lte': '6.2', 'vote_count.gte': '1500', include_adult: 'false' },
				'movie'
			],
			'top-tv': [
				'/discover/tv',
				{ sort_by: 'vote_average.desc', 'vote_count.gte': '1000', include_adult: 'false', without_genres: '10767,10763,10764,10766' },
				'tv'
			]
		};
		let src = sources[source];
		// genre:<schlüssel>:<movie|tv> – die bekanntesten Titel eines Genres
		const m = /^genre:([a-z]+):(movie|tv)$/.exec(String(source));
		if (!src && m && GENRES[m[1]] && GENRES[m[1]][m[2]]) {
			const type = m[2];
			const params = {
				sort_by: 'vote_count.desc',
				include_adult: 'false',
				with_genres: String(GENRES[m[1]][type]),
				'vote_count.gte': type === 'movie' ? '500' : '150'
			};
			if (type === 'tv') params.without_genres = '10767,10763,10764,10766';
			if (GENRES[m[1]].language) {
				params.with_original_language = GENRES[m[1]].language;
				params['vote_count.gte'] = type === 'movie' ? '200' : '100';
			}
			src = [`/discover/${type}`, params, type];
		}
		if (!src) throw new BadRequestError('source_invalid');
		const data = get(src[0], Object.assign({ language: l, page: p }, src[1]));
		return {
			page: data.page,
			totalPages: data.total_pages,
			results: (data.results || []).filter((r) => r.poster_path && !isNoise(r)).map((r) => summary(r, src[2]))
		};
	},

	/** Ähnliche Titel (TMDB-Empfehlungen), 7 Tage zwischengespeichert pro Titel und Sprache */
	similar(type, id, language, app) {
		const l = lang(language);
		const field = `similar_${l}`;
		const fetched = `fetched_similar_${l}`;
		let record = null;
		if (app) {
			try {
				record = app.findFirstRecordByFilter('titles', 'media_type = {:type} && tmdb_id = {:id}', { type, id });
			} catch (_) {
				record = null;
			}
			if (record && isFresh(record.getString(fetched))) {
				const raw = record.getString(field);
				if (raw && raw !== 'null') {
					const cachedList = JSON.parse(raw);
					// ältere Einträge ohne Genres bzw. Rausch-Kennzeichen neu laden
					if (!cachedList.length || (cachedList[0].genres && 'noise' in cachedList[0])) return { results: cachedList };
				}
			}
		}
		const data = get(`/${type}/${id}/recommendations`, { language: LANGS[l], page: 1 });
		const results = (data.results || [])
			.filter((r) => r.poster_path && (r.media_type === 'movie' || r.media_type === 'tv' || !r.media_type))
			.map((r) => summary(r, r.media_type || type));
		if (app) {
			if (!record) {
				record = new Record(app.findCollectionByNameOrId('titles'));
				record.set('tmdb_id', id);
				record.set('media_type', type);
			}
			record.set(field, results);
			record.set(fetched, new Date().toISOString());
			try {
				app.save(record);
			} catch (_) {
				/* gleichzeitig angelegt: dann eben beim nächsten Mal speichern */
			}
		}
		return { results };
	},

	/**
	 * Persönliche Empfehlungen (Issue #7): TMDB-Empfehlungen der eigenen gut bewerteten Titel (ab 7),
	 * zusammengeführt. Je öfter und je besser bewertet die Quellen, desto weiter oben.
	 * Alles, was schon in der eigenen Bibliothek steht (egal welcher Status), fällt raus.
	 */
	/**
	 * trash = „Trash-Abend“: statt guter Titel bekannte, schwach bewertete (4–6,4, viele Stimmen),
	 * passend zum eigenen Geschmack und zu den Lieblingstiteln
	 */
	recommendations(app, userId, language, onlyMine, trash, filter) {
		const only = filter || {};
		const user = app.findRecordById('users', userId);
		const readJson = (field) => {
			try {
				const v = JSON.parse(user.getString(field) || 'null');
				return Array.isArray(v) ? v : [];
			} catch (_) {
				return [];
			}
		};
		const all = app.findRecordsByFilter('library', 'user = {:user}', '-updated', 5000, 0, { user: userId });
		const own = {};
		const genresOf = {};
		all.forEach((r) => {
			const key = r.getString('media_type') + r.getInt('tmdb_id');
			own[key] = true;
			try {
				genresOf[key] = JSON.parse(r.getString('genres') || '[]') || [];
			} catch (_) {
				genresOf[key] = [];
			}
		});

		// Bewertungen am eigenen Maßstab messen: wer fast nur 8–10 vergibt, für den ist eine 7 eher schwach
		const scale = ratingScale(all.filter((r) => r.getString('status') === 'seen').map((r) => r.getInt('rating')));

		// Quellen: alle Titel über dem eigenen Schnitt (Gewicht 1–2,2 je nach Abstand) und die Top 10
		// (wie eine sehr gute Bewertung: Platz 1 = 2,0, Platz 10 = 1,55). Höchstens 80, die stärksten zuerst.
		const sources = {};
		const addSource = (type, id, title, weight) => {
			const key = type + id;
			if (!sources[key] || sources[key].weight < weight) sources[key] = { type, id, title, weight, key };
		};
		const topKeys = {};
		['top_movie', 'top_tv'].forEach((field) =>
			readJson(field)
				.slice(0, 10)
				.filter((t) => t && (t.type === 'movie' || t.type === 'tv') && Number(t.id) > 0)
				.forEach((t, rank) => {
					topKeys[t.type + Number(t.id)] = true;
					addSource(t.type, Number(t.id), String(t.title || ''), 2 - rank * 0.05);
				})
		);
		all.forEach((r) => {
			if (r.getString('status') !== 'seen' || !r.getInt('rating')) return;
			const z = scale.z(r.getInt('rating'));
			if (z < 0) return;
			addSource(r.getString('media_type'), r.getInt('tmdb_id'), r.getString('title'), Math.min(2.2, 1 + 0.6 * z));
		});
		const liked = Object.keys(sources)
			.map((k) => sources[k])
			.sort((a, b) => b.weight - a.weight)
			.slice(0, 80);
		if (liked.length < 1) return { needMore: true, basedOn: 0, results: [] };

		// Genre-Geschmack, ebenfalls am eigenen Maßstab: über dem Schnitt plus, darunter minus
		const taste = {};
		const bump = (keys, v) => (keys || []).forEach((g) => (taste[g] = (taste[g] || 0) + v));
		all.forEach((r) => {
			const key = r.getString('media_type') + r.getInt('tmdb_id');
			const status = r.getString('status');
			const rating = r.getInt('rating');
			if (status === 'seen') bump(genresOf[key], rating ? scale.z(rating) : 0.3);
			else if (status === 'watchlist') bump(genresOf[key], 0.5);
			else if (status === 'not_interested') bump(genresOf[key], -1.5);
		});
		Object.keys(topKeys).forEach((k) => bump(genresOf[k], 0.5));
		bump(readJson('genres'), 1);
		// „weniger davon“: deutlich im Geschmacksprofil und zusätzlich halber Wert für solche Titel
		const less = readJson('genres_less').filter((g) => typeof g === 'string');
		bump(less, -2);
		const maxTaste = Math.max(1, ...Object.keys(taste).map((g) => Math.abs(taste[g])));
		// Drama steckt in fast allem und sagt wenig aus
		const genreWeight = (g) => (g === 'drama' ? 0.35 : 1);
		const fit = (genres) => {
			if (!genres || !genres.length) return 1;
			let sum = 0;
			let w = 0;
			genres.forEach((g) => {
				sum += ((taste[g] || 0) / maxTaste) * genreWeight(g);
				w += genreWeight(g);
			});
			const f = Math.max(0.4, Math.min(1.6, 1 + 0.6 * (sum / w)));
			return genres.some((g) => less.indexOf(g) !== -1) ? f * 0.5 : f;
		};
		// Hat die Empfehlung überhaupt etwas mit dem Ausgangstitel zu tun?
		const overlap = (srcGenres, genres) => {
			if (!srcGenres || !srcGenres.length || !genres || !genres.length) return 1;
			const shared = genres.filter((g) => srcGenres.indexOf(g) !== -1);
			if (!shared.length) return 0.45;
			if (shared.length === 1 && shared[0] === 'drama' && srcGenres.length > 1) return 0.7;
			return 1;
		};
		// Qualität: TMDB-Wertung mit Stimmen-Ausgleich (wenige Stimmen ziehen Richtung 6,8), Serien liegen
		// auf TMDB im Schnitt höher. Hoch drei: eine 8,3 zählt rund achtmal so viel wie eine 6,7.
		const quality = (item) => {
			const r0 = (item.rating || 0) - (item.type === 'tv' ? 0.3 : 0);
			const votes = item.votes || 0;
			const r = (votes * r0 + 1500 * 6.8) / (votes + 1500);
			return Math.pow(Math.max(0.1, (r - 5.5) / 2), 3);
		};

		const lists = {};
		liked.forEach((src) => {
			try {
				lists[src.key] = this.similar(src.type, src.id, language, app).results || [];
			} catch (_) {
				lists[src.key] = [];
			}
		});

		// Reihen bündeln: Quellen mit ähnlichen Empfehlungslisten (Herr der Ringe + Hobbit, Toy Story 2 + 3,
		// MCU …) gelten als eine Gruppe und zählen pro Kandidat nur einmal
		const parent = {};
		const find = (k) => (parent[k] === k ? k : (parent[k] = find(parent[k])));
		liked.forEach((s) => (parent[s.key] = s.key));
		const top20 = {};
		liked.forEach((s) => (top20[s.key] = lists[s.key].slice(0, 20).map((i) => i.type + i.id)));
		for (let i = 0; i < liked.length; i++) {
			for (let j = i + 1; j < liked.length; j++) {
				const a = top20[liked[i].key];
				const b = top20[liked[j].key];
				if (!a.length || !b.length) continue;
				const shared = a.filter((x) => b.indexOf(x) !== -1).length;
				if (shared / (a.length + b.length - shared) >= 0.25) parent[find(liked[i].key)] = find(liked[j].key);
			}
		}

		const pool = {};
		liked.forEach((src) => {
			const cluster = find(src.key);
			lists[src.key].forEach((item, rank) => {
				const key = item.type + item.id;
				if (own[key] || (trash ? !isTrash(item) : !goodEnough(item))) return;
				const value = trash ? popularity(item) : quality(item);
				const points = src.weight * (1 - rank / 30) * value * overlap(genresOf[src.key], item.genres);
				if (!pool[key]) pool[key] = Object.assign({}, item, { clusters: {} });
				const c = pool[key].clusters[cluster];
				if (!c || c.points < points) pool[key].clusters[cluster] = { points, title: src.title };
			});
		});

		// Trash-Abend: dazu die bekanntesten schwach bewerteten Filme allgemein (ohne „weil du …“)
		if (trash) {
			[1, 2].forEach((page) => {
				let data = { results: [] };
				try {
					data = get('/discover/movie', {
						language: LANGS[lang(language)],
						page,
						sort_by: 'vote_count.desc',
						'vote_average.lte': '6.4',
						'vote_count.gte': '1500',
						include_adult: 'false'
					});
				} catch (_) {}
				(data.results || []).forEach((raw) => {
					if (!raw.poster_path) return;
					const item = summary(raw, 'movie');
					const key = item.type + item.id;
					if (own[key] || !isTrash(item)) return;
					if (!pool[key]) pool[key] = Object.assign({}, item, { clusters: {} });
					const c = pool[key].clusters.base;
					const points = 0.5 * popularity(item);
					if (!c || c.points < points) pool[key].clusters.base = { points, title: '' };
				});
			});
		}

		// Mehrere unabhängige Gruppen zählen mehr, aber abnehmend (1 + 1/√2 + 1/√3 …), statt pauschal ×1,6
		const scored = Object.keys(pool)
			.map((k) => {
				const r = pool[k];
				const parts = Object.keys(r.clusters)
					.map((c) => r.clusters[c])
					.sort((a, b) => b.points - a.points);
				const score = parts.reduce((sum, p, i) => sum + p.points / Math.sqrt(i + 1), 0) * fit(r.genres);
				const out = Object.assign({}, r, { score, because: parts.map((p) => p.title).filter(Boolean) });
				delete out.clusters;
				return out;
			})
			.sort((a, b) => b.score - a.score || b.votes - a.votes);

		// Vorn abwechseln: nicht nur Empfehlungen zu einem einzigen Lieblingstitel
		const results = [];
		const perSource = {};
		const rest = [];
		for (const r of scored) {
			const main = r.because[0];
			if (r.because.length === 1 && (perSource[main] || 0) >= 2 && results.length < 12) {
				rest.push(r);
				continue;
			}
			perSource[main] = (perSource[main] || 0) + 1;
			results.push(r);
		}
		// Mit Dienste-Filter erst filtern, dann kürzen (sonst fehlen passende Titel weiter hinten)
		// Filme/Serien und Genre: vor dem Kürzen filtern, damit trotzdem genug Titel übrig bleiben
		// „Für heute Abend“: Empfehlungen und die eigene Watchlist im Wechsel. Die Watchlist sortiert nach
		// Genre-Passung und TMDB-Wertung, damit oben steht, worauf man gerade am ehesten Lust hat.
		const keep = (r) =>
			((only.type !== 'movie' && only.type !== 'tv') || r.type === only.type) &&
			(!only.genre || !GENRES[only.genre] || (r.genres || []).indexOf(only.genre) !== -1);
		let base = results.concat(rest).filter(keep);
		if (only.tonight && !trash) {
			const wl = all
				.filter((r) => r.getString('status') === 'watchlist')
				.map((r) => {
					const type = r.getString('media_type');
					const key = type + r.getInt('tmdb_id');
					const item = {
						id: r.getInt('tmdb_id'),
						type,
						title: r.getString('title'),
						poster: r.getString('poster') || null,
						year: r.getInt('year') || null,
						rating: r.getFloat('vote') || null,
						votes: 3000,
						genres: genresOf[key] || [],
						because: [],
						fromWatchlist: true
					};
					item.score = quality(item) * fit(item.genres) * 10;
					return item;
				})
				.filter(keep)
				.sort((a, b) => b.score - a.score);
			const mixed = [];
			for (let i = 0; i < Math.max(wl.length, base.length); i++) {
				if (wl[i]) mixed.push(wl[i]);
				if (base[i]) mixed.push(base[i]);
			}
			base = mixed;
		}
		const wanted = base;
		const merged = wanted.slice(0, onlyMine ? 150 : 40).map((r) => {
			const out = Object.assign({}, r, { score: Math.round(r.score * 10) / 10, because: r.because.slice(0, 3) });
			return out;
		});
		if (onlyMine) {
			let services = [];
			try {
				services = JSON.parse(user.getString('services') || '[]') || [];
			} catch (_) {
				services = [];
			}
			if (!services.length) return { needMore: liked.length < 3, basedOn: liked.length, results: [], noServices: true };
			if (!Array.isArray(services)) services = [];
			const filtered = merged.filter((r) => this.availableOn(app, r.type, r.id, services)).slice(0, 40);
			return { needMore: liked.length < 3, basedOn: liked.length, results: filtered };
		}
		return { needMore: liked.length < 3, basedOn: liked.length, results: merged };
	},

	/** Alle Streaminganbieter in Deutschland (Filme + Serien), nach TMDB-Priorität (Issue #6) */
	providers(language) {
		const l = LANGS[lang(language)];
		const byId = {};
		['movie', 'tv'].forEach((type) => {
			const data = get(`/watch/providers/${type}`, { language: l, watch_region: 'DE' });
			(data.results || []).forEach((p) => {
				const prio = (p.display_priorities || {}).DE;
				const prev = byId[p.provider_id];
				if (!prev || (prio !== undefined && prio < prev.priority)) {
					byId[p.provider_id] = {
						id: p.provider_id,
						name: p.provider_name,
						logo: p.logo_path || null,
						priority: prio !== undefined ? prio : p.display_priority || 999
					};
				}
			});
		});
		return Object.keys(byId)
			.map((k) => byId[k])
			.sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
	},

	/** Läuft der Titel im Abo oder kostenlos bei einem der Dienste? */
	availableOn(app, type, id, serviceIds) {
		let detail;
		try {
			detail = this.title(app, type, id, 'de');
		} catch (_) {
			return false;
		}
		const p = detail.providersDE || {};
		const offers = [].concat(p.flatrate || [], p.free || [], p.ads || []);
		return offers.some((o) => serviceIds.indexOf(o.provider_id) !== -1);
	},

	/** Titel aus dem Zwischenspeicher oder frisch von TMDB */
	title(app, type, id, language) {
		if (type !== 'movie' && type !== 'tv') throw new BadRequestError('type_invalid');
		if (!(Number(id) > 0)) throw new BadRequestError('id_invalid');
		return cached(app, type, id, language, (l) => {
			const raw = get(`/${type}/${id}`, { language: LANGS[l], append_to_response: 'credits,watch/providers,external_ids' });
			const result = detail(raw, type);
			// Keine deutsche Beschreibung? Dann die englische nehmen.
			if (l === 'de' && !result.overview) {
				try {
					result.overview = get(`/${type}/${id}`, { language: LANGS.en }).overview || '';
					result.overviewLang = 'en';
				} catch (_) {
					/* ohne Beschreibung weiter */
				}
			}
			return result;
		});
	},

	/** Person aus dem Zwischenspeicher oder frisch von TMDB */
	person(app, id, language) {
		return cached(app, 'person', id, language, (l) => {
			const raw = get(`/person/${id}`, { language: LANGS[l], append_to_response: 'combined_credits' });
			const result = personDetail(raw);
			if (l === 'de' && !result.biography) {
				try {
					result.biography = get(`/person/${id}`, { language: LANGS.en }).biography || '';
					if (result.biography) result.biographyLang = 'en';
				} catch (_) {
					/* ohne Biografie weiter */
				}
			}
			return result;
		});
	}
};
