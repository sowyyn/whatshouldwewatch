<script lang="ts">
	// „Wo läuft das?“ in Deutschland (Issue #6). Daten von JustWatch über TMDB; die Quellenangabe ist Pflicht.
	import { auth } from '#lib/auth.svelte.ts';
	import { imageUrl, type ProviderOffer, type WatchProviders } from '#lib/tmdb.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';

	let { providers }: { providers: WatchProviders | null | undefined } = $props();

	const mine = $derived(new Set<number>(auth.user?.services ?? []));

	const groups = $derived.by(() => {
		if (!providers) return [];
		const free = [...(providers.free ?? []), ...(providers.ads ?? [])];
		const list: { key: MessageKey; offers: ProviderOffer[] }[] = [
			{ key: 'watch.flatrate', offers: providers.flatrate ?? [] },
			{ key: 'watch.free', offers: free },
			{ key: 'watch.rent', offers: providers.rent ?? [] },
			{ key: 'watch.buy', offers: providers.buy ?? [] }
		];
		return list
			.map((g) => ({
				...g,
				// eigene Dienste zuerst, Duplikate (frei + Werbung) raus
				offers: [...new Map(g.offers.map((o) => [o.provider_id, o])).values()].sort(
					(a, b) =>
						Number(mine.has(b.provider_id)) - Number(mine.has(a.provider_id)) || a.display_priority - b.display_priority
				)
			}))
			.filter((g) => g.offers.length);
	});

	const onMine = $derived(
		groups.find((g) => g.key === 'watch.flatrate' || g.key === 'watch.free')?.offers.filter((o) => mine.has(o.provider_id)) ?? []
	);
</script>

<section class="watch" aria-labelledby="watch-h">
	<h2 id="watch-h" class="display">{t('watch.title')}</h2>
	{#if groups.length === 0}
		<p class="muted">{t('watch.none')}</p>
	{:else}
		{#if mine.size && onMine.length}
			<p class="mine">{t('watch.onYours', { names: onMine.map((o) => o.provider_name).join(', ') })}</p>
		{:else if mine.size}
			<p class="muted">{t('watch.notOnYours')}</p>
		{/if}
		<dl>
			{#each groups as g (g.key)}
				<div class="group">
					<dt>{t(g.key)}</dt>
					<dd>
						<ul>
							{#each g.offers as o (o.provider_id)}
								<li class:own={mine.has(o.provider_id)} title={o.provider_name}>
									{#if o.logo_path}<img src={imageUrl(o.logo_path, 'w185')} alt="" />{/if}
									<span>{o.provider_name}</span>
								</li>
							{/each}
						</ul>
					</dd>
				</div>
			{/each}
		</dl>
	{/if}
	<p class="credit">
		{t('watch.credit')}
		{#if providers?.link?.startsWith('https://')}· <a href={providers.link} target="_blank" rel="noopener">{t('watch.moreInfo')}</a>{/if}
	</p>
</section>

<style>
	.watch {
		display: grid;
		gap: 12px;
	}
	h2 {
		font-size: 26px;
		line-height: 1;
	}
	.muted {
		color: var(--mute);
	}
	.mine {
		color: var(--amber);
		font-weight: 650;
	}
	dl {
		display: grid;
		gap: 14px;
	}
	dt {
		color: var(--faint);
		font-size: 13px;
		font-weight: 600;
		margin-bottom: 6px;
	}
	ul {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	li {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 4px 12px 4px 4px;
		border-radius: var(--radius-pill);
		background: var(--velvet);
		border: 1.5px solid var(--velvet-line);
		font-size: 13px;
	}
	li.own {
		border-color: var(--amber);
	}
	li img {
		width: 28px;
		height: 28px;
		border-radius: 50%;
	}
	.credit {
		color: var(--faint);
		font-size: 12px;
	}
	.credit a {
		text-decoration: underline;
		text-underline-offset: 2px;
	}
	.credit a:hover {
		color: var(--mute);
	}
</style>
