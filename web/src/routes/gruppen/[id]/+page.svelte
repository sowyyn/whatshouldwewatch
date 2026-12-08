<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		createGroupInvite,
		deleteGroup,
		getGroup,
		removeMembership,
		renameGroup,
		type Group,
		type Member
	} from '#lib/groups.ts';
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import LinkShare from '#lib/components/LinkShare.svelte';
	import GroupSuggestions from '#lib/components/GroupSuggestions.svelte';
	import GroupPolls from '#lib/components/GroupPolls.svelte';

	let group = $state<Group | null>(null);
	let notFound = $state(false);
	let error = $state<string | null>(null);
	let busy = $state(false);

	// direkt nach dem Anlegen: Einladen anbieten
	let inviteOpen = $state(new URLSearchParams(location.search).has('neu'));
	let note = $state('');
	let invite = $state<{ link: string; note: string } | null>(null);

	let renaming = $state(false);
	let newName = $state('');

	const id = $derived(page.params.id ?? '');
	const isOwner = $derived(!!group && group.owner === auth.user?.id);
	const me = $derived(group?.members.find((m) => m.id === auth.user?.id));

	async function load() {
		try {
			group = await getGroup(id);
			notFound = !group;
		} catch (err) {
			error = errorCode(err);
		}
	}
	$effect(() => {
		void id;
		load();
	});

	async function run(task: () => Promise<unknown>) {
		busy = true;
		error = null;
		try {
			await task();
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = false;
		}
	}

	function makeInvite(event: SubmitEvent) {
		event.preventDefault();
		run(async () => {
			const res = await createGroupInvite(id, note.trim());
			invite = { link: res.link, note: note.trim() };
			note = '';
		});
	}

	function remove(m: Member) {
		if (!confirm(t('groups.removeConfirm', { name: m.name }))) return;
		run(async () => {
			await removeMembership(m.membershipId);
			await load();
		});
	}

	function leave() {
		if (!me || !confirm(t('groups.leaveConfirm', { group: group?.name ?? '' }))) return;
		run(async () => {
			await removeMembership(me.membershipId);
			await goto('/gruppen');
		});
	}

	function saveName(event: SubmitEvent) {
		event.preventDefault();
		run(async () => {
			await renameGroup(id, newName.trim());
			renaming = false;
			await load();
		});
	}

	function destroy() {
		if (!confirm(t('groups.deleteConfirm', { group: group?.name ?? '' }))) return;
		run(async () => {
			await deleteGroup(id);
			await goto('/gruppen');
		});
	}

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}
</script>

<svelte:head>
	{#if group}<title>{group.name} · What Should We Watch?</title>{/if}
</svelte:head>

<div class="page">
	<a class="back" href="/gruppen"><Icon name="chevronLeft" size={18} />{t('groups.title')}</a>

	{#if notFound}
		<p class="error-text">{t('groups.notFound')}</p>
	{:else if !group}
		<p class="message" role="status">{t('search.loading')}</p>
	{:else}
		{#if renaming}
			<form class="rename" onsubmit={saveName}>
				<label class="input-label">
					{t('groups.nameLabel')}
					<input class="input" bind:value={newName} maxlength="60" required />
				</label>
				<button class="btn btn-primary" type="submit" disabled={busy || !newName.trim()}>{t('profile.save')}</button>
				<button class="btn btn-ghost" type="button" onclick={() => (renaming = false)}>{t('groups.cancel')}</button>
			</form>
		{:else}
			<h1 class="display">{group.name}</h1>
		{/if}

		{#if group.members.length > 1}
			<GroupPolls groupId={group.id} />
			<GroupSuggestions groupId={group.id} />
		{:else}
			<p class="message alone">{t('gsugg.alone')}</p>
		{/if}

		<section class="panel" aria-labelledby="members-h">
			<h2 id="members-h">{t('groups.members', { n: group.members.length })}</h2>
			<ul class="members">
				{#each group.members as m (m.id)}
					<li>
						<a class="member" href={m.id === auth.user?.id ? '/bibliothek' : `/mitglied/${m.id}`}>
							<Avatar name={m.name} id={m.id} />
							<span class="member-name">
								{m.name}
								{#if m.id === auth.user?.id}<span class="tag">{t('groups.you')}</span>{/if}
								{#if m.id === group.owner}<span class="tag">{t('groups.owner')}</span>{/if}
							</span>
							<Icon name="chevron" size={18} />
						</a>
						{#if isOwner && m.id !== auth.user?.id}
							<button class="icon-btn" onclick={() => remove(m)} disabled={busy} aria-label={t('groups.remove', { name: m.name })}>
								<Icon name="close" size={18} />
							</button>
						{/if}
					</li>
				{/each}
			</ul>
		</section>

		<section class="panel" aria-labelledby="invite-h">
			<h2 id="invite-h">{t('groups.inviteTitle')}</h2>
			<p>{t('groups.inviteLead')}</p>
			{#if inviteOpen || invite}
				<form class="invite-form" onsubmit={makeInvite}>
					<label class="input-label">
						{t('profile.inviteNoteLabel')}
						<input class="input" bind:value={note} maxlength="80" placeholder={t('profile.inviteNotePlaceholder')} />
					</label>
					<button class="btn btn-primary" type="submit" disabled={busy}><Icon name="ticket" size={20} />{t('profile.inviteCreate')}</button>
				</form>
				{#if invite}
					<p class="ready" role="status">
						{invite.note ? t('profile.inviteReady', { note: invite.note }) : t('profile.inviteReadyNoNote')}
					</p>
					<LinkShare link={invite.link} label={t('groups.inviteTitle')} shareTitle={t('groups.inviteShareTitle', { group: group.name })} />
				{/if}
			{:else}
				<button class="btn btn-primary" onclick={() => (inviteOpen = true)}><Icon name="ticket" size={20} />{t('groups.inviteTitle')}</button>
			{/if}
		</section>

		{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}

		<div class="danger">
			{#if isOwner}
				<button class="link" onclick={() => ((renaming = true), (newName = group?.name ?? ''))}>{t('groups.rename')}</button>
				<button class="link" onclick={destroy} disabled={busy}>{t('groups.delete')}</button>
			{:else}
				<button class="link" onclick={leave} disabled={busy}>{t('groups.leave')}</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
		max-width: 720px;
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--mute);
		font-size: 14px;
		min-height: 44px;
		justify-self: start;
	}
	.back:hover {
		color: var(--screen);
	}
	h1 {
		font-size: clamp(44px, 12vw, 80px);
		line-height: 0.9;
		overflow-wrap: anywhere;
	}
	.rename {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 10px;
	}
	.rename .input-label {
		flex: 1 1 220px;
	}
	.panel {
		width: 100%;
	}
	.members {
		list-style: none;
		display: grid;
		width: 100%;
	}
	.members li {
		display: flex;
		align-items: center;
		gap: 6px;
		border-top: 1px solid var(--velvet-line);
	}
	.members li:first-child {
		border-top: 0;
	}
	.member {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 0;
		color: var(--faint);
	}
	.member:hover .member-name {
		color: var(--amber);
	}
	.member-name {
		flex: 1;
		min-width: 0;
		color: var(--screen);
		font-weight: 600;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}
	.tag {
		font-size: 11px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 10px;
		background: var(--ground);
		color: var(--mute);
	}
	.icon-btn {
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--mute);
	}
	.icon-btn:hover {
		background: var(--ground);
		color: var(--screen);
	}
	.invite-form {
		display: grid;
		gap: 12px;
		justify-items: start;
		width: 100%;
	}
	.ready {
		font-weight: 600;
		color: var(--screen);
	}
	.message {
		color: var(--mute);
	}
	.alone {
		padding: 4px 0;
	}
	.danger {
		display: flex;
		flex-wrap: wrap;
		gap: 18px;
	}
	.link {
		color: var(--mute);
		font-size: 14px;
		text-decoration: underline;
		text-underline-offset: 3px;
		min-height: 44px;
	}
	.link:hover {
		color: var(--screen);
	}
</style>
