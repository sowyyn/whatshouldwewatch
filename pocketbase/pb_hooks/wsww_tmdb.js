// TMDB-Anbindung (Issue #3). Wird in den Handlern per require(`${__hooks}/wsww_tmdb.js`) geladen.
// Der Schlüssel bleibt auf dem Server (Umgebungsvariable TMDB_API_TOKEN).

const API = 'https://api.themoviedb.org/3';
const MAX_AGE_DAYS = 7; // danach neu laden; TMDB erlaubt höchstens 6 Monate
const LANGS = { de: 'de-DE', en: 'en-US' };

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
		votes: item.vote_count || 0
	};
}

/** Ausführliche Form für die Detailseite */
function detail(raw, type) {
	const base = summary(raw, type);
	const credits = raw.credits || {};
	const crew = credits.crew || [];
	return Object.assign(base, {
		tagline: raw.tagline || '',
		genres: (raw.genres || []).map((g) => g.name),
		runtime: type === 'movie' ? raw.runtime || null : null,
		episodeRuntime: type === 'tv' && raw.episode_run_time && raw.episode_run_time.length ? raw.episode_run_time[0] : null,
		seasons: type === 'tv' ? raw.number_of_seasons || null : null,
		episodes: type === 'tv' ? raw.number_of_episodes || null : null,
		status: raw.status || '',
		lastYear: type === 'tv' ? year(raw.last_air_date) : null,
		directors:
			type === 'movie'
				? crew.filter((c) => c.job === 'Director').map((c) => c.name).slice(0, 3)
				: (raw.created_by || []).map((c) => c.name).slice(0, 3),
		cast: (credits.cast || []).slice(0, 12).map((c) => ({
			name: c.name,
			character: c.character || '',
			profile: c.profile_path || null
		})),
		// Für Issue #6 („Wo läuft das?“) schon mitgespeichert
		providersDE: ((raw['watch/providers'] || {}).results || {}).DE || null
	});
}

function isFresh(pbDate) {
	if (!pbDate) return false;
	const t = new Date(String(pbDate).replace(' ', 'T')).getTime();
	return Date.now() - t < MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
}

module.exports = {
	lang,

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
				.filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
				.map((r) => summary(r))
		};
	},

	/** Titel aus dem Zwischenspeicher oder frisch von TMDB */
	title(app, type, id, language) {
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
			const cached = record.getString(dataField);
			if (cached && cached !== 'null') return JSON.parse(cached);
		}

		const raw = get(`/${type}/${id}`, { language: LANGS[l], append_to_response: 'credits,watch/providers' });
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

		if (!record) {
			record = new Record(app.findCollectionByNameOrId('titles'));
			record.set('tmdb_id', id);
			record.set('media_type', type);
		}
		record.set(dataField, result);
		record.set(fetchedField, new Date().toISOString());
		app.save(record);
		return result;
	}
};
