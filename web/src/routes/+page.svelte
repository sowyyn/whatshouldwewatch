<script lang="ts">
	import { onMount } from 'svelte';
	import { pb, pocketbaseUrl } from '#lib/pocketbase.ts';
	import { auth } from '#lib/auth.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';

	let status = $state<'checking' | 'ok' | 'down'>('checking');

	async function checkServer() {
		status = 'checking';
		try {
			await pb.health.check({ requestKey: null });
			status = 'ok';
		} catch {
			status = 'down';
		}
	}

	onMount(checkServer);
</script>

<section class="theatre">
	<div class="screen">
		<h1 class="display">{t('home.greeting', { name: auth.user?.name ?? '' })}</h1>
		<p class="lead">{t('home.lead')}</p>
	</div>
</section>

<section class="panel status-panel" aria-labelledby="server-h">
	<h2 id="server-h">{t('home.serverTitle')}</h2>
	<p class="status" data-status={status} role="status">
		<span class="dot" aria-hidden="true"></span>
		{#if status === 'checking'}{t('home.serverChecking')}{:else if status === 'ok'}{t('home.serverOk')}{:else}{t(
				'home.serverDown'
			)}{/if}
	</p>
	<p class="url">{pocketbaseUrl}</p>
	{#if status === 'down'}
		<button class="btn btn-ghost" onclick={checkServer}><Icon name="refresh" />{t('home.serverRetry')}</button>
	{/if}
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
		background: radial-gradient(70% 70% at 50% 0%, rgba(240, 166, 74, 0.2), rgba(240, 166, 74, 0.06) 45%, transparent 75%);
	}
	.screen {
		position: relative;
		z-index: 1;
		border-radius: var(--radius-surface);
		min-height: 320px;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: 12px;
		padding: 20px;
		background: linear-gradient(180deg, #6b3d18 0%, #3a2112 55%, #1e100c 100%);
		box-shadow:
			0 46px 60px -44px rgba(240, 166, 74, 0.55),
			0 12px 30px -12px rgba(0, 0, 0, 0.6);
	}
	h1 {
		font-size: clamp(46px, 13vw, 92px);
		line-height: 0.88;
		letter-spacing: 0.005em;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.lead {
		max-width: 60ch;
	}
	.status-panel {
		margin: var(--section) var(--gutter) 0;
	}
	.status {
		display: flex;
		align-items: center;
		gap: 10px;
		font-weight: 600;
		color: var(--screen);
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--faint);
	}
	.status[data-status='ok'] .dot {
		background: #7fc79a;
	}
	.status[data-status='down'] .dot {
		background: #e8705f;
	}
	.url {
		font-size: 14px;
		word-break: break-all;
	}
	@media (min-width: 900px) {
		.screen {
			min-height: 380px;
			padding: 36px 40px;
		}
		.status-panel {
			max-width: 560px;
		}
	}
</style>
