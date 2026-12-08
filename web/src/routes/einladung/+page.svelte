<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { auth, errorCode, hashParam } from '#lib/auth.svelte.ts';
	import { inviteInfo, joinGroup, type InviteInfo } from '#lib/groups.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import LinkShare from '#lib/components/LinkShare.svelte';

	const token = hashParam('token');
	// Wer schon angemeldet ist, bekommt kein zweites Konto
	const alreadySignedIn = auth.user !== null;

	let info = $state<InviteInfo | null>(null);
	let name = $state('');
	let busy = $state(false);
	let error = $state<string | null>(token ? null : 'invite_missing');
	let done = $state(false);

	// Neuer Link im selben Tab (nur der Teil nach # ändert sich): Seite neu laden, sonst bliebe der alte Stand stehen
	$effect(() => {
		const reload = () => location.reload();
		window.addEventListener('hashchange', reload);
		return () => window.removeEventListener('hashchange', reload);
	});

	onMount(async () => {
		if (!token) return;
		try {
			info = await inviteInfo(token);
			if (!info.valid) error = info.reason ?? 'invite_invalid';
		} catch (err) {
			error = errorCode(err);
		}
	});

	const lead = $derived.by(() => {
		if (info?.group && info.inviter) return t('invite.leadGroupFrom', { inviter: info.inviter, group: info.group.name });
		if (info?.group) return t('invite.leadGroup', { group: info.group.name });
		if (info?.inviter) return t('invite.leadFrom', { inviter: info.inviter });
		return '';
	});

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		busy = true;
		error = null;
		try {
			await auth.redeemInvite(token, name.trim());
			// Token aus der Adresszeile entfernen: die Einladung ist verbraucht
			history.replaceState(null, '', '/einladung');
			done = true;
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = false;
		}
	}

	async function join() {
		busy = true;
		error = null;
		try {
			const res = await joinGroup(token);
			history.replaceState(null, '', '/einladung');
			await goto(`/gruppen/${res.group.id}`);
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = false;
		}
	}

	const tokenProblem = $derived(
		error === 'invite_used' || error === 'invite_expired' || error === 'invite_invalid' || error === 'invite_missing'
	);
</script>

<section class="page">
	{#if done && auth.loginLink}
		<h1 class="display">{t('saveLink.title')}</h1>
		<p class="lead">{t('saveLink.lead')}</p>
		<div class="panel">
			<LinkShare link={auth.loginLink} label={t('profile.linkTitle')} />
			<p class="warning">{t('saveLink.warning')}</p>
		</div>
		<button class="btn btn-primary" onclick={() => goto('/nachtragen?start')}>{t('saveLink.continue')}</button>
	{:else if tokenProblem}
		<h1 class="display">{t('invite.title')}</h1>
		<p class="lead error-text" role="alert">{errorText(error ?? 'invite_invalid')}</p>
	{:else if alreadySignedIn}
		<h1 class="display">{info?.group ? info.group.name : t('invite.title')}</h1>
		{#if info?.group}
			<p class="lead">{lead}</p>
			{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
			<button class="btn btn-primary" onclick={join} disabled={busy}>{t('invite.joinGroup')}</button>
		{:else if info}
			<p class="lead">{t('invite.alreadyIn', { name: auth.user?.name ?? '' })}</p>
			<a class="btn btn-primary" href="/">{t('invite.toHome')}</a>
		{/if}
	{:else}
		<h1 class="display">{t('invite.title')}</h1>
		{#if lead}<p class="lead strong">{lead}</p>{/if}
		<p class="lead">{t('invite.lead')}</p>
		<form class="panel" onsubmit={submit}>
			<label class="input-label">
				{t('invite.nameLabel')}
				<input
					class="input"
					type="text"
					bind:value={name}
					placeholder={t('invite.namePlaceholder')}
					maxlength="40"
					autocomplete="nickname"
					required
				/>
			</label>
			{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
			<button class="btn btn-primary" type="submit" disabled={busy || !name.trim()}>
				{busy ? t('invite.working') : t('invite.submit')}
			</button>
		</form>
	{/if}
</section>

<style>
	.page {
		padding: 24px var(--gutter);
		display: grid;
		gap: 18px;
		justify-items: start;
		max-width: 640px;
	}
	h1 {
		font-size: clamp(44px, 12vw, 80px);
		line-height: 0.9;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.lead {
		max-width: 52ch;
	}
	.strong {
		color: var(--amber);
		font-weight: 650;
	}
	.panel {
		width: 100%;
	}
	.warning {
		color: var(--amber);
		font-weight: 600;
	}
</style>
