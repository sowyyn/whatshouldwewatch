<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { createGroup, listGroups, type Group } from '#lib/groups.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let groups = $state<Group[] | null>(null);
	let error = $state<string | null>(null);
	let creating = $state(false);
	let name = $state('');
	let busy = $state(false);

	onMount(() => {
		listGroups()
			.then((g) => (groups = g))
			.catch((err) => (error = errorCode(err)));
	});

	async function create(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = null;
		try {
			const g = await createGroup(name.trim());
			await goto(`/gruppen/${g.id}?neu`);
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = false;
		}
	}

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}
</script>

<div class="page">
	<div class="title-row">
		<h1 class="display">{t('groups.title')}</h1>
		{#if groups?.length && !creating}
			<button class="btn btn-primary" onclick={() => (creating = true)}><Icon name="plus" size={20} />{t('groups.new')}</button>
		{/if}
	</div>

	{#if creating || groups?.length === 0}
		<form class="panel" onsubmit={create}>
			<h2>{t('groups.new')}</h2>
			{#if groups?.length === 0}<p>{t('groups.emptyText')}</p>{/if}
			<label class="input-label">
				{t('groups.nameLabel')}
				<input class="input" bind:value={name} maxlength="60" placeholder={t('groups.namePlaceholder')} required />
			</label>
			<div class="row">
				<button class="btn btn-primary" type="submit" disabled={busy || !name.trim()}>{t('groups.create')}</button>
				{#if groups?.length}
					<button class="btn btn-ghost" type="button" onclick={() => (creating = false)}>{t('groups.cancel')}</button>
				{/if}
			</div>
		</form>
	{/if}

	{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}

	{#if groups === null && !error}
		<p class="message" role="status">{t('search.loading')}</p>
	{:else if groups?.length}
		<ul class="groups">
			{#each groups as g (g.id)}
				<li>
					<a href="/gruppen/{g.id}">
						<span class="info">
							<span class="name">{g.name}</span>
							<span class="sub">{t('groups.memberCount', { n: g.members.length })}</span>
						</span>
						<span class="faces">
							{#each g.members.slice(0, 5) as m (m.id)}<Avatar name={m.name} id={m.id} size={30} />{/each}
							{#if g.members.length > 5}<span class="more">+{g.members.length - 5}</span>{/if}
						</span>
						<Icon name="chevron" size={20} />
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 18px;
		max-width: 720px;
	}
	.title-row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px;
	}
	h1 {
		font-size: clamp(44px, 12vw, 80px);
		line-height: 0.9;
	}
	.panel {
		width: 100%;
	}
	.row {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}
	.message {
		color: var(--mute);
	}
	.groups {
		list-style: none;
		display: grid;
		gap: 10px;
	}
	.groups a {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 16px 18px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
		color: var(--mute);
		transition: border-color 0.2s;
	}
	.groups a:hover {
		border-color: var(--amber);
	}
	.info {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.name {
		font: 800 24px/1 var(--font-display);
		text-transform: uppercase;
		color: var(--screen);
		overflow-wrap: anywhere;
	}
	.sub {
		font-size: 14px;
	}
	.faces {
		display: flex;
	}
	.faces :global(.avatar + .avatar) {
		margin-left: -8px;
	}
	.more {
		margin-left: 6px;
		font-size: 13px;
		align-self: center;
	}
</style>
