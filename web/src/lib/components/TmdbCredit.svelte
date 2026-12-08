<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
</script>

<p class="credit">
	<a href="https://www.themoviedb.org" target="_blank" rel="noopener">{t('tmdb.credit')}</a>
	· <a href="/ueber">{t('about.link')}</a>
</p>

<style>
	.credit {
		padding: 28px var(--gutter) 0;
		color: var(--faint);
		font-size: 12px;
	}
	.credit a:hover {
		color: var(--mute);
	}
</style>
