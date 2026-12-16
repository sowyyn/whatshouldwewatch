<script lang="ts">
	import { t } from '#lib/i18n/index.svelte.ts';
	import Icon from './Icon.svelte';
</script>

<section class="theatre">
	<div class="screen">
		<span class="ticket" aria-hidden="true"><Icon name="ticket" size={40} /></span>
		<h1 class="display">{t('welcome.title')}</h1>
		<p class="lead">{t('welcome.text')}</p>
		<p class="hint">{t('welcome.hasLink')}</p>
	</div>
</section>

<style>
	.theatre {
		position: relative;
		padding: 4px var(--gutter) 0;
	}
	.theatre::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		height: 300px;
		pointer-events: none;
		background: radial-gradient(70% 70% at 50% 0%, rgb(var(--amber-rgb) / 0.2), rgb(var(--amber-rgb) / 0.06) 45%, transparent 75%);
	}
	.screen {
		position: relative;
		z-index: 1;
		border-radius: var(--radius-surface);
		min-height: 420px;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: 14px;
		padding: 24px 20px;
		background: linear-gradient(180deg, var(--stage-top) 0%, var(--stage-mid) 55%, var(--stage-low) 100%);
		box-shadow:
			0 46px 60px -44px rgb(var(--amber-rgb) / 0.55),
			0 12px 30px -12px rgba(0, 0, 0, 0.6);
	}
	.ticket {
		color: var(--amber);
	}
	h1 {
		font-size: clamp(46px, 13vw, 92px);
		line-height: 0.88;
		letter-spacing: 0.005em;
		text-wrap: balance;
	}
	.lead {
		max-width: 52ch;
	}
	.hint {
		max-width: 52ch;
		color: var(--mute);
		font-size: 14px;
	}
	@media (min-width: 900px) {
		.screen {
			min-height: 460px;
			padding: 40px;
		}
	}
</style>
