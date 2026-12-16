<script lang="ts">
	// Abstimmung (Issue #10): abstimmen mit Ja / Egal / Nein, live sehen, wer fertig ist, danach Gewinner und alle Stimmen
	import { onDestroy, untrack } from 'svelte';
	import { page } from '$app/state';
	import { closePoll, getPoll, remaining, vote, watchPoll, type PollState, type VoteValue } from '#lib/polls.ts';
	import { imageUrl, titleHref } from '#lib/tmdb.ts';
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { t, errorText } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import WatchedPanel from '#lib/components/WatchedPanel.svelte';
	import { library } from '#lib/library.svelte.ts';

	let poll = $state<PollState | null>(null);
	let error = $state<string | null>(null);
	let pending = $state<string | null>(null);
	let now = $state(Date.now());
	let unsubscribe: (() => void) | null = null;
	const tick = setInterval(() => (now = Date.now()), 30000);

	const id = $derived(page.params.id ?? '');

	async function refresh() {
		try {
			const before = poll?.watched?.attendees.length ?? -1;
			poll = await getPoll(id);
			// jemand anderes hat „Haben wir geschaut“ eingetragen: eigene Bibliothek nachladen
			if ((poll.watched?.attendees.length ?? -1) !== before && before !== -1) library.refresh();
		} catch (err) {
			error = errorCode(err);
		}
	}

	$effect(() => {
		const pollId = id;
		// nur von der ID abhängig: Laden und Abo dürfen den Effekt nicht erneut auslösen
		untrack(() => {
			poll = null;
			error = null;
			refresh();
		});
		let active = true;
		watchPoll(pollId, () => untrack(refresh))
			.then((stop) => {
				// Seite schon verlassen oder andere Abstimmung: Abo sofort wieder beenden
				if (active) unsubscribe = stop;
				else stop();
			})
			.catch(() => {});
		return () => {
			active = false;
			unsubscribe?.();
			unsubscribe = null;
		};
	});
	onDestroy(() => clearInterval(tick));

	const choices: { value: VoteValue; icon: IconName; label: MessageKey }[] = [
		{ value: 2, icon: 'thumbUp', label: 'poll.yes' },
		{ value: 1, icon: 'meh', label: 'poll.meh' },
		{ value: 0, icon: 'thumbDown', label: 'poll.no' }
	];

	async function cast(optionId: string, value: VoteValue) {
		if (!poll || poll.status !== 'open') return;
		pending = optionId;
		error = null;
		try {
			poll = await vote(poll.id, optionId, value);
		} catch (err) {
			error = errorCode(err);
			refresh();
		} finally {
			pending = null;
		}
	}

	async function end() {
		if (!poll || !confirm(t('poll.endConfirm'))) return;
		try {
			poll = await closePoll(poll.id);
		} catch (err) {
			error = errorCode(err);
		}
	}

	const left = $derived.by(() => {
		void now;
		return poll ? remaining(poll.deadline) : null;
	});
	const myCount = $derived(poll ? poll.options.filter((o) => o.myVote !== null).length : 0);
	const winner = $derived(poll?.options.find((o) => o.id === poll?.winner));
	const ranking = $derived(
		poll && poll.status === 'closed'
			? [...poll.options].sort(
					(a, b) =>
						Number(b.id === poll!.winner) - Number(a.id === poll!.winner) ||
						Number(a.result?.vetoed && !poll!.vetoIgnored) - Number(b.result?.vetoed && !poll!.vetoIgnored) ||
						(b.result?.points ?? 0) - (a.result?.points ?? 0)
				)
			: []
	);
	const maxPoints = $derived(poll ? poll.members.length * 2 : 2);

	function leftText() {
		if (!left || left.past) return t('poll.ending');
		if (left.days) return t('poll.leftDays', { d: left.days, h: left.hours });
		if (left.hours) return t('poll.leftHours', { h: left.hours, m: left.minutes });
		return t('poll.leftMinutes', { m: Math.max(1, left.minutes) });
	}

	function voteIcon(v: VoteValue): IconName {
		return v === 2 ? 'thumbUp' : v === 1 ? 'meh' : 'thumbDown';
	}

</script>

<svelte:head>
	{#if poll}<title>{poll.title || t('poll.untitled')} · {poll.group.name}</title>{/if}
</svelte:head>

<div class="page">
	{#if error && !poll}
		<p class="error-text" role="alert">{errorText(error)}</p>
	{:else if !poll}
		<p class="muted" role="status">{t('search.loading')}</p>
	{:else}
		<a class="back" href="/gruppen/{poll.group.id}"><Icon name="chevronLeft" size={18} />{poll.group.name}</a>

		{#if poll.status === 'closed' && winner}
			<section class="theatre" aria-labelledby="winner-h">
				<div class="screen">
					{#if winner.poster}<img class="winner-poster" src={imageUrl(winner.poster, 'w342')} alt="" />{/if}
					<div class="winner-text">
						<p class="kick-line"><Icon name="trophy" size={18} />{t('poll.winnerIs')}</p>
						<h1 id="winner-h" class="display">{winner.title}</h1>
						<p class="muted">
							{t('poll.points', { n: winner.result?.points ?? 0, max: maxPoints })}
							{#if poll.tieBroken}· {t('poll.tieBroken')}{/if}
						</p>
						{#if poll.vetoIgnored}<p class="muted">{t('poll.vetoIgnored')}</p>{/if}
						<a class="btn btn-primary" href={titleHref({ type: winner.type, id: winner.tmdbId })}>{t('poll.toTitle')}</a>
					</div>
				</div>
			</section>
		{:else}
			<header class="head">
				<h1 class="display">{poll.title || t('poll.untitled')}</h1>
				<p class="meta">
					<span><Icon name="clock" size={16} />{leftText()}</span>
					{#if poll.veto}<span class="badge">{t('poll.vetoOn')}</span>{/if}
				</p>
			</header>
		{/if}

		{#if poll.status === 'closed' && winner}
			<WatchedPanel {poll} onUpdate={(p) => (poll = p)} />
		{/if}

		<section class="voters" aria-label={t('poll.whoVoted')}>
			{#each poll.members as m (m.id)}
				{@const done = poll.voters.includes(m.id)}
				<span class="voter" class:done title={done ? t('poll.done', { name: m.name }) : t('poll.waiting', { name: m.name })}>
					<Avatar name={m.name} id={m.id} size={32} />
					{#if done}<span class="tick"><Icon name="check" size={12} /></span>{/if}
					<span class="voter-name">{m.id === auth.user?.id ? t('groups.you') : m.name}</span>
				</span>
			{/each}
			<p class="muted">{t('poll.progress', { n: poll.voters.length, total: poll.members.length })}</p>
		</section>

		{#if poll.status === 'open'}
			<p class="hint">{t('poll.yourProgress', { n: myCount, total: poll.options.length })} {t('poll.secret')}</p>
			<ol class="options">
				{#each poll.options as o (o.id)}
					<li class="option">
						<a class="poster" href={titleHref({ type: o.type, id: o.tmdbId })}>
							{#if o.poster}<img src={imageUrl(o.poster, 'w185')} alt="" loading="lazy" />{/if}
						</a>
						<div class="body">
							<a class="title" href={titleHref({ type: o.type, id: o.tmdbId })}>{o.title}</a>
							<span class="muted">{[o.year, o.type === 'tv' ? t('title.series') : t('title.movie')].filter(Boolean).join(' · ')}</span>
							<div class="choices" role="radiogroup" aria-label={t('poll.voteFor', { title: o.title })}>
								{#each choices as c (c.value)}
									<button
										class="choice choice-{c.value}"
										role="radio"
										aria-checked={o.myVote === c.value}
										disabled={pending === o.id}
										onclick={() => cast(o.id, c.value)}
									>
										<Icon name={c.icon} size={20} /><span>{t(c.label)}</span>
									</button>
								{/each}
							</div>
						</div>
					</li>
				{/each}
			</ol>
			{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
			{#if poll.createdBy.id === auth.user?.id}
				<button class="btn btn-ghost" onclick={end}>{t('poll.endNow')}</button>
			{/if}
		{:else}
			<section aria-labelledby="results-h">
				<h2 id="results-h" class="display">{t('poll.results')}</h2>
				<ol class="results">
					{#each ranking as o (o.id)}
						{@const r = o.result}
						<li class:won={o.id === poll.winner} class:vetoed={r?.vetoed && !poll.vetoIgnored}>
							<div class="row">
								<span class="r-title">{o.title}</span>
								<span class="r-points">{r?.points ?? 0}</span>
							</div>
							<div class="bar"><span style:width="{((r?.points ?? 0) / maxPoints) * 100}%"></span></div>
							<div class="who">
								{#each o.votes ?? [] as v (v.id)}
									<span class="vote vote-{v.value}" title={`${v.name}: ${t(v.value === 2 ? 'poll.yes' : v.value === 1 ? 'poll.meh' : 'poll.no')}`}>
										<Icon name={voteIcon(v.value)} size={14} />{v.name}
									</span>
								{/each}
								{#if r?.vetoed && !poll.vetoIgnored}<span class="veto-note">{t('poll.vetoed')}</span>{/if}
							</div>
						</li>
					{/each}
				</ol>
			</section>
		{/if}
	{/if}
</div>

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
		max-width: 760px;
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
	.muted {
		color: var(--mute);
		font-size: 14px;
	}
	.head h1 {
		font-size: clamp(40px, 11vw, 72px);
		line-height: 0.9;
		overflow-wrap: anywhere;
	}
	.meta {
		margin-top: 10px;
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		align-items: center;
		color: var(--mute);
		font-size: 14px;
	}
	.meta span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.badge {
		padding: 2px 10px;
		border-radius: 10px;
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
		font-size: 12px;
		font-weight: 700;
	}
	/* Gewinner auf der Leinwand */
	.theatre {
		position: relative;
	}
	.theatre::after {
		content: '';
		position: absolute;
		left: -20%;
		right: -20%;
		top: 100%;
		height: 260px;
		pointer-events: none;
		background: radial-gradient(60% 70% at 50% 0%, rgb(var(--amber-rgb) / 0.22), transparent 75%);
	}
	.screen {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: 110px 1fr;
		gap: 18px;
		align-items: end;
		padding: 20px;
		border-radius: var(--radius-surface);
		background: linear-gradient(180deg, var(--stage-top) 0%, var(--stage-mid) 55%, var(--stage-low) 100%);
		box-shadow:
			0 46px 60px -44px rgb(var(--amber-rgb) / 0.55),
			0 12px 30px -12px rgba(0, 0, 0, 0.6);
	}
	.winner-poster {
		width: 100%;
		aspect-ratio: 2 / 3;
		object-fit: cover;
		border-radius: var(--radius-poster);
		box-shadow: 0 10px 20px -12px rgba(0, 0, 0, 0.8);
	}
	.winner-text {
		display: grid;
		gap: 8px;
		justify-items: start;
		min-width: 0;
	}
	.kick-line {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--amber);
		font-weight: 700;
	}
	.winner-text h1 {
		font-size: clamp(34px, 9vw, 64px);
		line-height: 0.9;
		overflow-wrap: anywhere;
	}
	.voters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
		position: relative;
		z-index: 1;
	}
	.voter {
		position: relative;
		display: grid;
		justify-items: center;
		gap: 4px;
		opacity: 0.55;
	}
	.voter.done {
		opacity: 1;
	}
	.tick {
		position: absolute;
		top: -2px;
		right: -4px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--amber);
		color: var(--amber-ink);
		box-shadow: 0 0 0 2px var(--ground);
	}
	.voter-name {
		font-size: 12px;
		color: var(--mute);
		max-width: 72px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.voters .muted {
		flex-basis: 100%;
	}
	.hint {
		color: var(--mute);
		font-size: 14px;
	}
	.options {
		list-style: none;
		display: grid;
		gap: 10px;
	}
	.option {
		display: grid;
		grid-template-columns: 72px 1fr;
		gap: 14px;
		padding: 12px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
	}
	.poster {
		aspect-ratio: 2 / 3;
		border-radius: var(--radius-poster);
		overflow: hidden;
		background: var(--ground);
		align-self: start;
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.body {
		display: grid;
		gap: 4px;
		align-content: start;
		min-width: 0;
	}
	.title {
		font-weight: 700;
	}
	.title:hover {
		color: var(--amber);
	}
	.choices {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 6px;
		margin-top: 8px;
	}
	.choice {
		display: grid;
		justify-items: center;
		gap: 2px;
		padding: 8px 4px;
		border-radius: 12px;
		border: 1.5px solid var(--velvet-line);
		background: var(--ground);
		color: var(--mute);
		font-size: 12px;
		font-weight: 650;
		transition:
			background 0.15s,
			border-color 0.15s,
			transform 0.15s var(--ease-out);
	}
	.choice:active {
		transform: scale(0.95);
	}
	.choice[aria-checked='true'].choice-2 {
		background: var(--amber);
		border-color: var(--amber);
		color: var(--amber-ink);
	}
	.choice[aria-checked='true'].choice-1 {
		background: #5a4a44;
		border-color: #8f7b74;
		color: var(--screen);
	}
	.choice[aria-checked='true'].choice-0 {
		background: #6b2a2a;
		border-color: #e8a093;
		color: var(--screen);
	}
	h2 {
		font-size: 26px;
		line-height: 1;
		margin-bottom: 12px;
	}
	.results {
		list-style: none;
		display: grid;
		gap: 12px;
	}
	.results li {
		display: grid;
		gap: 6px;
		padding: 12px 14px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
	}
	.results li.won {
		border-color: var(--amber);
	}
	.results li.vetoed {
		opacity: 0.6;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font-weight: 650;
	}
	.r-points {
		font-variant-numeric: tabular-nums;
		color: var(--amber);
	}
	.bar {
		height: 6px;
		border-radius: 3px;
		background: var(--ground);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--amber);
		border-radius: 3px;
	}
	.who {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		font-size: 12px;
	}
	.vote {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 8px;
		border-radius: 10px;
		background: var(--ground);
		color: var(--mute);
	}
	.vote-2 {
		color: var(--amber);
	}
	.vote-0 {
		color: #e8a093;
	}
	.veto-note {
		color: #e8a093;
		font-weight: 650;
	}
	@media (min-width: 900px) {
		.screen {
			grid-template-columns: 170px 1fr;
			padding: 32px;
		}
		.option {
			grid-template-columns: 92px 1fr;
		}
		.choices {
			max-width: 360px;
		}
	}
</style>
