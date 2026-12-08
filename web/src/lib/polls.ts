// Abstimmungen (Issue #10)
import { pb } from '#lib/pocketbase.ts';

export type VoteValue = 0 | 1 | 2;

export interface PollOption {
	id: string;
	tmdbId: number;
	type: 'movie' | 'tv';
	title: string;
	poster: string | null;
	year: number | null;
	myVote: VoteValue | null;
	/** erst nach dem Ende */
	result?: { points: number; yes: number; meh: number; no: number; vetoed: boolean };
	votes?: { id: string; name: string; value: VoteValue }[];
}

export interface PollState {
	id: string;
	/** „Haben wir geschaut“ (Issue #11) */
	watched: { on: string; attendees: { id: string; name: string }[] } | null;
	group: { id: string; name: string };
	title: string;
	createdBy: { id: string; name: string };
	deadline: string;
	veto: boolean;
	status: 'open' | 'closed';
	created: string;
	closedAt: string;
	members: { id: string; name: string }[];
	/** wer schon alles bewertet hat */
	voters: string[];
	winner: string;
	tieBroken: boolean;
	vetoIgnored: boolean;
	options: PollOption[];
}

export interface PollSummary {
	id: string;
	title: string;
	status: 'open' | 'closed';
	deadline: string;
	created: string;
	optionCount: number;
	voterCount: number;
	memberCount: number;
	voted: boolean;
	winner: { title: string; poster: string | null; tmdbId: number; type: 'movie' | 'tv' } | null;
}

export interface NewPollOption {
	id: number;
	type: 'movie' | 'tv';
	title: string;
	poster: string | null;
	year: number | null;
}

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 10;

export function createPoll(groupId: string, data: { title: string; hours: number; veto: boolean; options: NewPollOption[] }) {
	return pb.send<PollState>(`/api/wsww/groups/${groupId}/polls`, { method: 'POST', body: data });
}

export function listPolls(groupId: string) {
	return pb.send<PollSummary[]>(`/api/wsww/groups/${groupId}/polls`, { requestKey: null });
}

export function getPoll(id: string) {
	return pb.send<PollState>(`/api/wsww/polls/${id}`, { requestKey: null });
}

export function vote(id: string, option: string, value: VoteValue) {
	return pb.send<PollState>(`/api/wsww/polls/${id}/vote`, { method: 'POST', body: { option, value }, requestKey: null });
}

export function markWatched(id: string, attendees: string[]) {
	return pb.send<PollState>(`/api/wsww/polls/${id}/watched`, { method: 'POST', body: { attendees } });
}

export function closePoll(id: string) {
	return pb.send<PollState>(`/api/wsww/polls/${id}/close`, { method: 'POST' });
}

/** Echtzeit: meldet jede Änderung der Abstimmung (neue Stimmen, Ende). Gibt die Abmeldefunktion zurück. */
export async function watchPoll(id: string, onChange: () => void): Promise<() => void> {
	return pb.collection('polls').subscribe(id, () => onChange());
}

/** Restzeit grob in Tagen/Stunden/Minuten */
export function remaining(deadline: string): { days: number; hours: number; minutes: number; past: boolean } {
	const ms = new Date(deadline.replace(' ', 'T')).getTime() - Date.now();
	const past = ms <= 0;
	const total = Math.max(0, Math.floor(ms / 60000));
	return { days: Math.floor(total / 1440), hours: Math.floor((total % 1440) / 60), minutes: total % 60, past };
}
