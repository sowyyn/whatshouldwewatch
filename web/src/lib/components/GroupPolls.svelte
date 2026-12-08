<script lang="ts">
	// Abstimmungen auf der Gruppenseite: laufende, letzte Gewinner, neue starten (Issue #10)
	import { listPolls, remaining, type PollSummary } from '#lib/polls.ts';
	import { imageUrl } from '#lib/tmdb.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Icon from './Icon.svelte';

	let { groupId }: { groupId: string } = $props();
	let polls = $state<PollSummary[]>([]);

	$effect(() => {
		listPolls(groupId)
			.then((p) => (polls = p))
			.catch(() => (polls = []));
	});

	const open = $derived(polls.filter((p) => p.status === 'open'));
	const closed = $derived(polls.filter((p) => p.status === 'closed').slice(0, 3));

	function leftText(deadline: string) {
		const l = remaining(deadline);
		if (l.past) return t('poll.ending');
		if (l.days) return t('poll.leftDays', { d: l.days, h: l.hours });
		if (l.hours) return t('poll.leftHours', { h: l.hours, m: l.minutes });
		return t('poll.leftMinutes', { m: Math.max(1, l.minutes) });
	}
</script>

<section class="polls" aria-label={t('poll.section')}>
	{#each open as p (p.id)}
		<a class="open" href="/abstimmung/{p.id}">
			<Icon name="vote" size={24} />
			<span class="text">
				<strong>{p.title || t('poll.untitled')}</strong>
				<span>{t('poll.progress', { n: p.voterCount, total: p.memberCount })} · {leftText(p.deadline)}</span>
			</span>
			<span class="btn btn-primary small">{p.voted ? t('poll.view') : t('poll.voteNow')}</span>
		</a>
	{/each}

	<a class="btn btn-ghost start" href="/gruppen/{groupId}/abstimmung"><Icon name="vote" size={20} />{t('poll.startNew')}</a>

	{#if closed.length}
		<div class="past">
			<h3>{t('poll.recentWinners')}</h3>
			<ul>
				{#each closed as p (p.id)}
					<li>
						<a href="/abstimmung/{p.id}">
							{#if p.winner?.poster}<img src={imageUrl(p.winner.poster, 'w185')} alt="" />{:else}<span class="ph"></span>{/if}
							<span class="text">
								<strong>{p.winner?.title ?? '–'}</strong>
								<span>{p.title || t('poll.untitled')}</span>
							</span>
							<Icon name="trophy" size={18} />
						</a>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</section>

<style>
	.polls {
		display: grid;
		gap: 10px;
	}
	.open {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 12px;
		padding: 14px 16px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1.5px solid var(--amber);
		color: var(--amber);
	}
	.text {
		display: grid;
		gap: 2px;
		min-width: 0;
		color: var(--mute);
		font-size: 13px;
	}
	.text strong {
		color: var(--screen);
		font-size: 15px;
	}
	.small {
		height: 38px;
		padding: 0 14px;
		font-size: 14px;
	}
	.start {
		justify-self: start;
	}
	.past h3 {
		font-size: 14px;
		color: var(--faint);
		font-weight: 650;
		margin: 6px 0 8px;
	}
	.past ul {
		list-style: none;
		display: grid;
		gap: 6px;
	}
	.past a {
		display: grid;
		grid-template-columns: 32px 1fr auto;
		align-items: center;
		gap: 10px;
		color: var(--amber);
	}
	.past img,
	.past .ph {
		width: 32px;
		aspect-ratio: 2 / 3;
		border-radius: 4px;
		object-fit: cover;
		background: var(--velvet);
	}
	.past a:hover strong {
		color: var(--amber);
	}
</style>
