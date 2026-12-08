<script lang="ts">
	import { goto } from '$app/navigation';
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { i18n, locales, t, type Locale } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import LinkShare from '#lib/components/LinkShare.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ServicePicker from '#lib/components/ServicePicker.svelte';
	import TopShelf from '#lib/components/TopShelf.svelte';
	import { readTop } from '#lib/top10.ts';

	const topMovies = $derived(readTop(auth.user, 'movie'));
	const topSeries = $derived(readTop(auth.user, 'tv'));

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}

	// --- Name ---
	let name = $state(auth.user?.name ?? '');
	let nameState = $state<'idle' | 'saving' | 'saved' | string>('idle');
	const nameChanged = $derived(name.trim() !== (auth.user?.name ?? '') && name.trim().length > 0);

	async function saveName(event: SubmitEvent) {
		event.preventDefault();
		nameState = 'saving';
		try {
			await auth.updateProfile({ name: name.trim() });
			nameState = 'saved';
			setTimeout(() => (nameState = 'idle'), 2000);
		} catch (err) {
			nameState = errorCode(err);
		}
	}

	// --- Sprache ---
	async function setLanguage(code: Locale) {
		i18n.locale = code;
		try {
			await auth.updateProfile({ language: code });
		} catch {
			/* lokal gilt die Wahl trotzdem */
		}
	}

	// --- Anmeldelink ---
	let showLink = $state(false);
	let linkError = $state<string | null>(null);

	async function rotate() {
		if (!confirm(t('profile.rotateConfirm'))) return;
		linkError = null;
		try {
			await auth.rotateKey();
			showLink = true;
		} catch (err) {
			linkError = errorCode(err);
		}
	}

	// --- Einladen ---
	let note = $state('');
	let inviteBusy = $state(false);
	let invite = $state<{ link: string; note: string } | null>(null);
	let inviteError = $state<string | null>(null);

	async function createInvite(event: SubmitEvent) {
		event.preventDefault();
		inviteBusy = true;
		inviteError = null;
		try {
			const res = await auth.createInvite(note.trim());
			invite = { link: res.link, note: note.trim() };
			note = '';
		} catch (err) {
			inviteError = errorCode(err);
		} finally {
			inviteBusy = false;
		}
	}

	// --- Abmelden ---
	function logout() {
		if (!confirm(t('profile.logoutConfirm'))) return;
		auth.logout();
		goto('/');
	}
</script>

<div class="page">
	<h1 class="display">{t('profile.title')}</h1>

	<form class="panel" onsubmit={saveName}>
		<label class="input-label">
			{t('profile.nameLabel')}
			<input class="input" type="text" bind:value={name} maxlength="40" autocomplete="nickname" required />
		</label>
		{#if nameState !== 'idle' && nameState !== 'saving' && nameState !== 'saved'}
			<p class="error-text" role="alert">{errorText(nameState)}</p>
		{/if}
		<button class="btn btn-primary" type="submit" disabled={!nameChanged || nameState === 'saving'}>
			{#if nameState === 'saved'}<Icon name="check" />{t('profile.saved')}{:else}{t('profile.save')}{/if}
		</button>
	</form>

	<section class="panel top" aria-labelledby="top-h">
		<div class="top-head">
			<h2 id="top-h">{t('top.title')}</h2>
			<a class="btn btn-ghost" href="/top10">{topMovies.length || topSeries.length ? t('top.edit') : t('top.create')}</a>
		</div>
		{#if topMovies.length}
			<h3>{t('top.movies')}</h3>
			<TopShelf list={topMovies} label={t('top.movies')} />
		{/if}
		{#if topSeries.length}
			<h3>{t('top.series')}</h3>
			<TopShelf list={topSeries} label={t('top.series')} />
		{/if}
		{#if !topMovies.length && !topSeries.length}
			<p class="top-hint">{t('top.profileHint')}</p>
		{/if}
	</section>

	<section class="panel" aria-labelledby="lang-h">
		<h2 id="lang-h">{t('lang.label')}</h2>
		<div class="segmented" role="radiogroup" aria-labelledby="lang-h">
			{#each locales as code (code)}
				<button role="radio" aria-checked={i18n.locale === code} onclick={() => setLanguage(code)}>
					{t(code === 'de' ? 'lang.de' : 'lang.en')}
				</button>
			{/each}
		</div>
	</section>

	<ServicePicker />

	<section class="panel" aria-labelledby="link-h">
		<h2 id="link-h">{t('profile.linkTitle')}</h2>
		<p>{t('profile.linkLead')}</p>
		{#if auth.loginLink}
			{#if showLink}
				<LinkShare link={auth.loginLink} label={t('profile.linkTitle')} />
			{/if}
			<div class="row">
				<button class="btn btn-ghost" onclick={() => (showLink = !showLink)}>
					{showLink ? t('profile.linkHide') : t('profile.linkShow')}
				</button>
				<button class="btn btn-ghost" onclick={rotate}><Icon name="refresh" />{t('profile.rotate')}</button>
			</div>
		{:else}
			<p>{t('profile.linkMissing')}</p>
			<button class="btn btn-primary" onclick={rotate}><Icon name="refresh" />{t('profile.rotate')}</button>
		{/if}
		{#if linkError}<p class="error-text" role="alert">{errorText(linkError)}</p>{/if}
	</section>

	<section class="panel" aria-labelledby="invite-h">
		<h2 id="invite-h">{t('profile.inviteTitle')}</h2>
		<p>{t('profile.inviteLead')}</p>
		<form class="invite-form" onsubmit={createInvite}>
			<label class="input-label">
				{t('profile.inviteNoteLabel')}
				<input
					class="input"
					type="text"
					bind:value={note}
					maxlength="80"
					placeholder={t('profile.inviteNotePlaceholder')}
				/>
			</label>
			<button class="btn btn-primary" type="submit" disabled={inviteBusy}>
				<Icon name="ticket" />{t('profile.inviteCreate')}
			</button>
		</form>
		{#if inviteError}<p class="error-text" role="alert">{errorText(inviteError)}</p>{/if}
		{#if invite}
			<p class="ready" role="status">
				{invite.note ? t('profile.inviteReady', { note: invite.note }) : t('profile.inviteReadyNoNote')}
			</p>
			<LinkShare link={invite.link} label={t('profile.inviteTitle')} shareTitle={t('profile.inviteShareTitle')} />
		{/if}
	</section>

	<div class="foot">
		<button class="btn btn-ghost logout" onclick={logout}><Icon name="logout" />{t('profile.logout')}</button>
		{#if auth.user?.admin}
			<a class="about-link" href="/admin"><Icon name="users" size={18} />{t('admin.link')}</a>
		{/if}
		<a class="about-link" href="/ueber"><Icon name="info" size={18} />{t('about.link')}</a>
	</div>
</div>

<style>
	.top {
		width: 100%;
		overflow: hidden;
	}
	.top-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		width: 100%;
	}
	.top h3 {
		font-size: 14px;
		font-weight: 650;
		color: var(--mute);
	}
	.top-hint {
		color: var(--mute);
		font-size: 14px;
	}
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		gap: 16px;
		max-width: 680px;
	}
	h1 {
		font-size: clamp(44px, 12vw, 80px);
		line-height: 0.9;
		margin-bottom: 6px;
	}
	.panel {
		width: 100%;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.invite-form {
		display: grid;
		gap: 12px;
		justify-items: start;
		width: 100%;
	}
	.ready {
		color: var(--screen);
		font-weight: 600;
	}
	.segmented {
		display: inline-flex;
		padding: 4px;
		gap: 4px;
		border-radius: var(--radius-pill);
		background: var(--ground);
		border: 1px solid var(--velvet-line);
	}
	.segmented button {
		height: 40px;
		padding: 0 18px;
		border-radius: 20px;
		font-weight: 600;
		color: var(--mute);
	}
	.segmented button[aria-checked='true'] {
		background: var(--amber);
		color: var(--amber-ink);
	}
	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-top: 8px;
	}
	.about-link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--mute);
		font-size: 14px;
		min-height: 44px;
	}
	.about-link:hover {
		color: var(--screen);
	}
</style>
