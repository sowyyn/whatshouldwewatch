<script lang="ts">
	// Eigene Streamingdienste auswählen (Issue #6). Speichert direkt im Profil.
	import { onMount } from 'svelte';
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { getProviders, imageUrl, type Provider } from '#lib/tmdb.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Icon from './Icon.svelte';

	const TOP = 18;
	let providers = $state<Provider[]>([]);
	let showAll = $state(false);
	let filter = $state('');
	let error = $state<string | null>(null);
	let saving = $state(false);

	const selected = $derived(new Set<number>(auth.user?.services ?? []));

	const visible = $derived.by(() => {
		const q = filter.trim().toLowerCase();
		if (q) return providers.filter((p) => p.name.toLowerCase().includes(q));
		if (showAll) return providers;
		// Oben: gewählte + die wichtigsten
		const top = providers.slice(0, TOP);
		const extra = providers.filter((p) => selected.has(p.id) && !top.includes(p));
		return [...top, ...extra];
	});

	async function toggle(id: number) {
		const next = new Set(selected);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		saving = true;
		error = null;
		try {
			await auth.updateProfile({ services: [...next] });
		} catch (err) {
			error = errorCode(err);
		} finally {
			saving = false;
		}
	}

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}

	onMount(() => {
		getProviders()
			.then((list) => (providers = list))
			.catch((err) => (error = errorCode(err)));
	});
</script>

<section class="panel" aria-labelledby="services-h">
	<h2 id="services-h">{t('services.title')}</h2>
	<p>{t('services.lead')}</p>

	{#if providers.length > TOP}
		<label class="search">
			<Icon name="search" size={18} />
			<span class="visually-hidden">{t('services.search')}</span>
			<input type="search" bind:value={filter} placeholder={t('services.search')} />
		</label>
	{/if}

	{#if providers.length === 0 && !error}
		<p role="status">{t('search.loading')}</p>
	{:else}
		<ul class="grid">
			{#each visible as p (p.id)}
				<li>
					<button
						class="service"
						class:on={selected.has(p.id)}
						aria-pressed={selected.has(p.id)}
						disabled={saving}
						onclick={() => toggle(p.id)}
					>
						{#if p.logo}
							<img src={imageUrl(p.logo, 'w185')} alt="" loading="lazy" />
						{/if}
						<span class="name">{p.name}</span>
						{#if selected.has(p.id)}<span class="tick"><Icon name="check" size={14} /></span>{/if}
					</button>
				</li>
			{/each}
		</ul>
		{#if !filter && providers.length > TOP}
			<button class="link" onclick={() => (showAll = !showAll)}>
				{showAll ? t('services.showLess') : t('services.showAll', { n: providers.length })}
			</button>
		{/if}
	{/if}
	<p class="count" aria-live="polite">{t('services.selected', { n: selected.size })}</p>
	{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
</section>

<style>
	.panel {
		width: 100%;
	}
	.search {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		height: 44px;
		padding: 0 14px;
		border-radius: var(--radius-pill);
		background: var(--ground);
		border: 1px solid var(--velvet-line);
		color: var(--mute);
	}
	.search:focus-within {
		border-color: var(--amber);
	}
	.search input {
		flex: 1;
		min-width: 0;
		background: none;
		border: 0;
		outline: none;
		color: var(--screen);
		font: 15px/1 var(--font-ui);
	}
	.grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
		gap: 10px;
		width: 100%;
	}
	.service {
		position: relative;
		width: 100%;
		display: grid;
		justify-items: center;
		gap: 6px;
		padding: 10px 6px;
		border-radius: var(--radius-surface);
		border: 1.5px solid var(--velvet-line);
		background: var(--ground);
		transition:
			border-color 0.15s,
			background 0.15s;
	}
	.service:hover {
		border-color: var(--faint);
	}
	.service.on {
		border-color: var(--amber);
		background: rgba(240, 166, 74, 0.1);
	}
	.service img {
		width: 44px;
		height: 44px;
		border-radius: 10px;
	}
	.name {
		font-size: 12px;
		line-height: 1.2;
		text-align: center;
		color: var(--mute);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.on .name {
		color: var(--screen);
	}
	.tick {
		position: absolute;
		top: 6px;
		right: 6px;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--amber);
		color: var(--amber-ink);
	}
	.link {
		color: var(--amber);
		font-weight: 600;
		min-height: 44px;
	}
	.count {
		font-size: 14px;
	}
</style>
