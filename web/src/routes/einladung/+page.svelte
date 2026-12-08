<script lang="ts">
	import { goto } from '$app/navigation';
	import { auth, errorCode, hashParam } from '#lib/auth.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import LinkShare from '#lib/components/LinkShare.svelte';

	const token = hashParam('token');
	// Wer schon angemeldet ist, bekommt kein zweites Konto
	const alreadySignedIn = auth.user !== null;

	let name = $state('');
	let busy = $state(false);
	let error = $state<string | null>(token ? null : 'invite_missing');
	let done = $state(false);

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
	{:else if alreadySignedIn}
		<h1 class="display">{t('invite.title')}</h1>
		<p class="lead">{t('invite.alreadyIn', { name: auth.user?.name ?? '' })}</p>
		<a class="btn btn-primary" href="/">{t('invite.toHome')}</a>
	{:else}
		<h1 class="display">{t('invite.title')}</h1>
		{#if token && error !== 'invite_used' && error !== 'invite_expired' && error !== 'invite_invalid'}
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
		{:else if error}
			<p class="lead error-text" role="alert">{errorText(error)}</p>
		{/if}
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
	}
	.lead {
		max-width: 52ch;
	}
	.panel {
		width: 100%;
	}
	.warning {
		color: var(--amber);
		font-weight: 600;
	}
</style>
