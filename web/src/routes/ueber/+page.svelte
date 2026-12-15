<script lang="ts">
	// Über die App und Quellenangaben (Issue #13).
	// Pflicht laut TMDB-API-Bedingungen: offizielles TMDB-Logo (unverändert, kleiner als unser eigenes Logo),
	// Hinweistext und Link. JustWatch als Quelle der Streaming-Angaben, OMDb (CC BY-NC 4.0) für Bewertungen.
	import { t, i18n } from '#lib/i18n/index.svelte.ts';

	const buildDate = new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
		new Date(__BUILD_DATE__ + 'T12:00:00')
	);
</script>

<div class="page">
	<header class="brand-block">
		<p class="wordmark" aria-label="What Should We Watch?">What Should <span aria-hidden="true">We</span> Watch?</p>
		<p class="lead">{t('about.lead')}</p>
	</header>

	<section class="panel" aria-labelledby="how-h">
		<h2 id="how-h">{t('about.howTitle')}</h2>
		<ol class="steps">
			<li>{t('about.step1')}</li>
			<li>{t('about.step2')}</li>
			<li>{t('about.step3')}</li>
			<li>{t('about.step4')}</li>
		</ol>
	</section>

	<section class="panel" aria-labelledby="credits-h">
		<h2 id="credits-h">{t('about.creditsTitle')}</h2>

		<div class="credit">
			<a class="tmdb" href="https://www.themoviedb.org" target="_blank" rel="noopener" aria-label="The Movie Database (TMDB)">
				<img src="/credits/tmdb.svg" alt="The Movie Database (TMDB)" width="120" height="16" />
			</a>
			<p>{t('about.tmdb')}</p>
			<p class="notice">{t('about.tmdbNotice')}</p>
		</div>

		<div class="credit">
			<h3>JustWatch</h3>
			<p>{t('about.justwatch')}</p>
		</div>

		<div class="credit">
			<h3>OMDb</h3>
			<p>
				{t('about.omdb')}
				<a href="https://www.omdbapi.com" target="_blank" rel="noopener">omdbapi.com</a> ·
				<a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener">CC BY-NC 4.0</a>
			</p>
		</div>

		<div class="credit">
			<h3>{t('about.techTitle')}</h3>
			<p>{t('about.tech')}</p>
		</div>
	</section>

	<section class="panel" aria-labelledby="code-h">
		<h2 id="code-h">{t('about.codeTitle')}</h2>
		<p>{t('about.code')}</p>
		<a class="btn btn-ghost code-link" href="https://github.com/sowyyn/whatshouldwewatch" target="_blank" rel="noopener">
			{t('about.codeLink')}
		</a>
		<p class="version">
			{t('about.version', { v: __APP_VERSION__, date: buildDate })} ·
			<a href="https://github.com/sowyyn/whatshouldwewatch/blob/main/CHANGELOG.md" target="_blank" rel="noopener">{t('about.changelog')}</a>
		</p>
	</section>

	<section class="panel" aria-labelledby="privacy-h">
		<h2 id="privacy-h">{t('about.privacyTitle')}</h2>
		<p>{t('about.privacy')}</p>
	</section>
</div>

<style>
	.version {
		margin-top: 12px;
		color: var(--mute);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.version a {
		text-decoration: underline;
		text-underline-offset: 2px;
	}
	.code-link {
		justify-self: start;
		margin-top: 10px;
	}
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
		max-width: 720px;
	}
	.brand-block {
		display: grid;
		gap: 12px;
		padding: 8px 0 6px;
	}
	/* Unser Logo ist bewusst größer als das TMDB-Logo (TMDB-Bedingungen) */
	.wordmark {
		font: 800 clamp(40px, 11vw, 72px) / 0.9 var(--font-display);
		text-transform: uppercase;
		letter-spacing: 0.005em;
		text-wrap: balance;
	}
	.wordmark span {
		color: var(--amber);
	}
	.lead {
		color: var(--screen);
		max-width: 60ch;
	}
	.panel {
		width: 100%;
	}
	.steps {
		display: grid;
		gap: 8px;
		padding-left: 22px;
		color: var(--mute);
	}
	.steps li::marker {
		color: var(--amber);
		font-weight: 700;
	}
	.credit {
		display: grid;
		gap: 6px;
		padding: 12px 0;
		border-top: 1px solid var(--velvet-line);
		width: 100%;
	}
	.credit:first-of-type {
		border-top: 0;
		padding-top: 4px;
	}
	.credit h3 {
		font-size: 15px;
		font-weight: 700;
	}
	.credit p {
		color: var(--mute);
		font-size: 14px;
	}
	.notice {
		font-style: italic;
	}
	.tmdb {
		justify-self: start;
		display: inline-block;
		line-height: 0;
	}
	.tmdb img {
		width: 120px;
		height: auto;
	}
	a:not(.tmdb) {
		text-decoration: underline;
		text-underline-offset: 2px;
	}
	a:not(.tmdb):hover {
		color: var(--screen);
	}
</style>
