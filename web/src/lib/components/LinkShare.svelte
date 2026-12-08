<script lang="ts">
	import QRCode from 'qrcode';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Icon from './Icon.svelte';

	let {
		link,
		label,
		shareTitle,
		showQr = true
	}: { link: string; label: string; shareTitle?: string; showQr?: boolean } = $props();

	let copied = $state(false);
	let qrSvg = $state('');
	const canShare = typeof navigator.share === 'function';

	$effect(() => {
		if (!showQr) return;
		QRCode.toString(link, {
			type: 'svg',
			margin: 1,
			errorCorrectionLevel: 'M',
			color: { dark: '#140A0E', light: '#F4EFE8' }
		}).then((svg) => (qrSvg = svg));
	});

	async function copy() {
		await navigator.clipboard.writeText(link);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}

	async function share() {
		try {
			await navigator.share({ title: shareTitle ?? label, url: link });
		} catch {
			/* abgebrochen */
		}
	}
</script>

<div class="share">
	<label class="field">
		<span class="visually-hidden">{label}</span>
		<input type="text" readonly value={link} onfocus={(e) => e.currentTarget.select()} />
	</label>
	<div class="buttons">
		<button class="btn btn-primary" onclick={copy}>
			<Icon name={copied ? 'check' : 'copy'} />{copied ? t('share.copied') : t('share.copy')}
		</button>
		{#if canShare}
			<button class="btn btn-ghost" onclick={share}><Icon name="share" />{t('share.share')}</button>
		{/if}
	</div>
	{#if showQr && qrSvg}
		<figure class="qr">
			{@html qrSvg}
			<figcaption>{t('share.qrHint')}</figcaption>
		</figure>
	{/if}
</div>

<style>
	.share {
		display: grid;
		gap: 12px;
		width: 100%;
	}
	input {
		width: 100%;
		height: 48px;
		padding: 0 14px;
		border-radius: var(--radius-surface);
		border: 1px solid var(--velvet-line);
		background: var(--ground);
		color: var(--mute);
		font: 14px/1 var(--font-ui);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.qr {
		display: grid;
		justify-items: start;
		gap: 8px;
	}
	.qr :global(svg) {
		width: 168px;
		height: 168px;
		border-radius: var(--radius-surface);
	}
	figcaption {
		color: var(--mute);
		font-size: 14px;
	}
</style>
