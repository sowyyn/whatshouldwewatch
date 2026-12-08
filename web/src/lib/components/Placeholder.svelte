<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';

	let { page }: { page: MessageKey } = $props();
</script>

<section class="placeholder">
	<h1 class="display">{t('placeholder.title', { page: t(page) })}</h1>
	<p>{t('placeholder.text')}</p>
	<a class="btn btn-primary" href="/">{t('placeholder.back')}</a>
</section>

<style>
	.placeholder {
		padding: 40px var(--gutter);
		display: grid;
		gap: 14px;
		justify-items: start;
	}
	h1 {
		font-size: clamp(40px, 10vw, 72px);
		line-height: 0.9;
		text-wrap: balance;
	}
	p {
		color: var(--mute);
		max-width: 60ch;
	}
</style>
