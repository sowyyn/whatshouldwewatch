<script lang="ts">
	// Admin-Bereich (nur für Konten mit users.admin): Übersicht, Anmeldelinks erneuern,
	// Personen entfernen, offene Einladungen zurückziehen. Neue Einladungen gibt es im Profil.
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { getOverview, newLoginLink, removeUser, revokeInvite, type AdminOverview, type AdminUser } from '#lib/admin.ts';
	import { t, i18n } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import LinkShare from '#lib/components/LinkShare.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let data = $state<AdminOverview | null>(null);
	let error = $state<string | null>(null);
	let busy = $state<string | null>(null);
	/** frisch erzeugter Anmeldelink je Person */
	let links = $state<Record<string, string>>({});
	let query = $state('');

	async function load() {
		try {
			data = await getOverview();
		} catch (err) {
			error = errorCode(err);
		}
	}
	if (auth.user?.admin) load();

	const users = $derived(
		(data?.users ?? []).filter((u) => !query.trim() || u.name.toLowerCase().includes(query.trim().toLowerCase()))
	);

	const dateFmt = $derived(new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'short', year: 'numeric' }));
	const date = (s: string) => (s ? dateFmt.format(new Date(s.replace(' ', 'T'))) : '');

	async function makeLink(u: AdminUser) {
		if (!confirm(t('admin.linkConfirm', { name: u.name }))) return;
		busy = u.id;
		error = null;
		try {
			links = { ...links, [u.id]: await newLoginLink(u.id) };
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = null;
		}
	}

	async function remove(u: AdminUser) {
		if (!confirm(t('admin.removeConfirm', { name: u.name }))) return;
		busy = u.id;
		error = null;
		try {
			await removeUser(u.id);
			await load();
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = null;
		}
	}

	async function revoke(id: string) {
		if (!confirm(t('admin.revokeConfirm'))) return;
		busy = id;
		try {
			await revokeInvite(id);
			await load();
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = null;
		}
	}

	function errorText(code: string) {
		const k = `error.${code}` as MessageKey;
		return t(k) === k ? t('error.unknown') : t(k);
	}
</script>

<div class="page">
	<h1 class="display">{t('admin.title')}</h1>

	{#if !auth.user?.admin}
		<p class="muted">{t('admin.notAllowed')}</p>
	{:else if !data && !error}
		<p class="muted" role="status">{t('search.loading')}</p>
	{:else}
		{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
		{#if data}
			<dl class="stats">
				<div><dt>{t('admin.statUsers')}</dt><dd>{data.stats.users}</dd></div>
				<div><dt>{t('admin.statGroups')}</dt><dd>{data.stats.groups}</dd></div>
				<div><dt>{t('admin.statLibrary')}</dt><dd>{data.stats.library}</dd></div>
				<div><dt>{t('admin.statPolls')}</dt><dd>{data.stats.polls}</dd></div>
			</dl>

			<section class="panel" aria-labelledby="people-h">
				<h2 id="people-h">{t('admin.people')}</h2>
				{#if data.users.length > 8}
					<label class="visually-hidden" for="admin-q">{t('admin.searchPeople')}</label>
					<input id="admin-q" class="input" type="search" placeholder={t('admin.searchPeople')} bind:value={query} />
				{/if}
				<ul class="people">
					{#each users as u (u.id)}
						<li>
							<div class="person">
								<Avatar name={u.name} id={u.id} size={36} />
								<div class="who">
									<a class="name" href="/mitglied/{u.id}">{u.name}{#if u.admin}<span class="badge">Admin</span>{/if}</a>
									<span class="meta">
										{t('admin.meta', { seen: u.seen, watchlist: u.watchlist, groups: u.groups, date: date(u.created) })}
									</span>
								</div>
							</div>
							{#if u.id !== auth.user?.id}
								<div class="actions">
									<button class="btn btn-ghost small" onclick={() => makeLink(u)} disabled={busy === u.id}>
										<Icon name="refresh" size={16} />{t('admin.newLink')}
									</button>
									<button class="btn btn-ghost small danger" onclick={() => remove(u)} disabled={busy === u.id}>
										<Icon name="close" size={16} />{t('admin.remove')}
									</button>
								</div>
							{/if}
							{#if links[u.id]}
								<p class="hint">{t('admin.linkReady', { name: u.name })}</p>
								<LinkShare link={links[u.id]} label={t('admin.linkLabel', { name: u.name })} showQr={false} />
							{/if}
						</li>
					{/each}
				</ul>
			</section>

			<section class="panel" aria-labelledby="inv-h">
				<h2 id="inv-h">{t('admin.invites')}</h2>
				{#if data.invites.length === 0}
					<p class="muted">{t('admin.noInvites')}</p>
				{:else}
					<ul class="invites">
						{#each data.invites as i (i.id)}
							<li>
								<div class="who">
									<span class="name">{i.note || t('admin.inviteNoNote')}</span>
									<span class="meta">
										{[i.by && t('admin.inviteBy', { name: i.by }), i.group, t('admin.inviteUntil', { date: date(i.expiresAt) })]
											.filter(Boolean)
											.join(' · ')}
									</span>
								</div>
								<button class="btn btn-ghost small" onclick={() => revoke(i.id)} disabled={busy === i.id}>{t('admin.revoke')}</button>
							</li>
						{/each}
					</ul>
				{/if}
				<a class="link" href="/profil">{t('admin.inviteHint')}</a>
			</section>

			<p class="muted small-print">{t('admin.dashboardHint')}</p>
		{/if}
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
	h1 {
		font-size: clamp(40px, 11vw, 72px);
		line-height: 0.9;
	}
	h2 {
		font: 800 24px/1 var(--font-display);
		text-transform: uppercase;
	}
	.muted {
		color: var(--mute);
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}
	.stats div {
		padding: 12px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
	}
	.stats dt {
		color: var(--mute);
		font-size: 12px;
	}
	.stats dd {
		font: 800 30px/1 var(--font-display);
		font-variant-numeric: tabular-nums;
		color: var(--screen);
	}
	.panel {
		width: 100%;
	}
	.people,
	.invites {
		list-style: none;
		display: grid;
		width: 100%;
	}
	.people li,
	.invites li {
		display: grid;
		gap: 10px;
		padding: 12px 0;
		border-top: 1px solid var(--velvet-line);
	}
	.people li:first-child,
	.invites li:first-child {
		border-top: 0;
	}
	.invites li {
		grid-template-columns: 1fr auto;
		align-items: center;
	}
	.person {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}
	.who {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.name {
		font-weight: 650;
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	.badge {
		font-size: 11px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: var(--radius-pill);
		background: var(--amber);
		color: var(--amber-ink);
	}
	.meta {
		color: var(--mute);
		font-size: 13px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.small {
		min-height: 40px;
		height: 40px;
		padding: 0 14px;
		font-size: 14px;
	}
	.danger {
		color: #e8a093;
	}
	.hint {
		font-size: 14px;
		color: var(--screen);
	}
	.link {
		color: var(--mute);
		font-size: 14px;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.small-print {
		font-size: 13px;
	}
	@media (max-width: 420px) {
		.stats {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
