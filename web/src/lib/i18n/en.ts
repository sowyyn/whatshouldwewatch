import type { MessageKey } from './de';

// English texts. Fehlende Schlüssel fallen automatisch auf Deutsch zurück.
const en: Partial<Record<MessageKey, string>> = {
	'app.name': 'What Should We Watch?',
	'nav.main': 'Main navigation',
	'nav.home': 'Home',
	'nav.search': 'Search',
	'nav.groups': 'Groups',
	'nav.library': 'Library',
	'nav.profile': 'Profile',
	'nav.searchAction': 'Search',

	'home.greeting': 'Hi {name}',
	'home.lead':
		"Your home screen is on its way: tonight's pick, your watchlist and what your groups are voting on.",
	'home.serverTitle': 'Server connection',
	'home.serverChecking': 'Checking connection …',
	'home.serverOk': 'Server reachable',
	'home.serverDown': 'Server not reachable. Is PocketBase running?',
	'home.serverRetry': 'Check again',

	'welcome.title': 'Invite only',
	'welcome.text':
		'What Should We Watch? is private. Get an invite link from someone in your circle and you are in within a minute.',
	'welcome.hasLink': 'Already had a sign-in link? Just open it again.',

	'invite.title': "You're invited",
	'invite.lead': 'How should the others see you? Your name shows up in groups and votes.',
	'invite.nameLabel': 'Your name',
	'invite.namePlaceholder': 'e.g. Lisa',
	'invite.submit': "Let's go",
	'invite.working': 'One moment …',
	'invite.alreadyIn': "You're already signed in as {name}. You can pass this invite on to someone else.",
	'invite.toHome': 'Go to home',

	'saveLink.title': 'Save this link',
	'saveLink.lead':
		"This is your personal key, there is no password. With this link you can always get back in, on any device.",
	'saveLink.warning': 'Keep it to yourself: whoever has the link is you.',
	'saveLink.continue': 'Saved, continue',

	'login.working': 'Signing you in …',
	'login.title': "That didn't work",

	'error.invite_missing': 'This link has no invite in it. Check that you copied all of it.',
	'error.invite_invalid': "This invite doesn't exist. Check that you copied the whole link.",
	'error.invite_used': 'This invite has already been used. Ask for a new one.',
	'error.invite_expired': 'This invite has expired (they last 7 days). Ask for a new one.',
	'error.name_invalid': 'Please enter a name with 1 to 40 characters.',
	'error.key_missing': 'This link has no key in it. Check that you copied all of it.',
	'error.key_invalid':
		'This sign-in link no longer works. A new one may have been created. Ask the admin for a new link.',
	'error.network': "Can't reach the server. Check your connection and try again.",
	'error.unknown': 'Something went wrong. Please try again.',

	'profile.title': 'Profile',
	'profile.nameLabel': 'Display name',
	'profile.save': 'Save',
	'profile.saved': 'Saved',
	'profile.linkTitle': 'Your sign-in link',
	'profile.linkLead':
		'Open it on another device or scan the QR code to sign in there. Whoever has the link is you.',
	'profile.linkShow': 'Show link',
	'profile.linkHide': 'Hide link',
	'profile.linkMissing': "Your link isn't stored on this device. Create a new one.",
	'profile.rotate': 'Create new link',
	'profile.rotateConfirm': 'Your current link will stop working. Create a new link?',
	'profile.inviteTitle': 'Invite someone',
	'profile.inviteLead': 'The link lasts 7 days and works for one person.',
	'profile.inviteNoteLabel': 'Who is it for? (only you see this)',
	'profile.inviteNotePlaceholder': 'e.g. Tom',
	'profile.inviteCreate': 'Create invite',
	'profile.inviteReady': 'Invite for {note} is ready',
	'profile.inviteReadyNoNote': 'Invite is ready',
	'profile.inviteShareTitle': 'Invite to What Should We Watch?',
	'profile.logout': 'Sign out',
	'profile.logoutConfirm':
		'Sign out on this device? You can only get back in with your sign-in link, so save it first.',

	'share.copy': 'Copy',
	'share.copied': 'Copied',
	'share.share': 'Share',
	'share.qrHint': 'Scan with your phone camera',

	'search.label': 'Search movies and series',
	'search.placeholder': 'Search a movie or series …',
	'search.hint': 'Type a title, e.g. “Dune” or “The Bear”.',
	'search.loading': 'Searching …',
	'search.empty': 'Nothing found for “{q}”. Maybe spelled differently?',
	'search.results': 'Search results',
	'search.more': 'Load more',

	'title.movie': 'Movie',
	'title.series': 'Series',
	'title.minutes': '{m} min',
	'title.hoursMinutes': '{h} h {m} min',
	'title.season': '{n} season',
	'title.seasons': '{n} seasons',
	'title.tmdbRating': 'on TMDB · {n} votes',
	'title.posterAlt': 'Poster of {title}',
	'title.noOverview': 'There is no description for this title yet.',
	'title.genres': 'Genres',
	'title.directedBy': 'Directed by',
	'title.createdBy': 'Created by',
	'title.episodesLabel': 'Episodes',
	'title.perEpisode': 'about {m} min each',
	'title.ratings': 'Ratings',
	'title.ratingsCredit': 'IMDb, Rotten Tomatoes and Metacritic scores via OMDb (omdbapi.com, CC BY-NC 4.0).',
	'title.cast': 'Cast',

	'person.badge': 'Person',
	'person.photoAlt': 'Photo of {name}',
	'person.acting': 'Acting',
	'person.directing': 'Directing',
	'person.writing': 'Writing',
	'person.production': 'Production',
	'person.born': 'Born {date} ({age} years)',
	'person.lived': '{born} – {died} ({age} years)',
	'person.more': 'Read more',
	'person.less': 'Show less',
	'person.knownFor': 'Known for',
	'person.credits': 'Filmography',
	'person.filterAll': 'All',
	'person.filterMovies': 'Movies',
	'person.filterSeries': 'Series',
	'person.episodes': '{n} episodes',
	'person.showAll': 'Show all {n}',

	'tmdb.credit': 'Movie and series data and images from TMDB (The Movie Database). This app uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.',

	'error.tmdb_not_configured': 'The movie database is not set up yet (TMDB key missing on the server).',
	'error.tmdb_unavailable': 'The movie database is not responding right now. Try again in a moment.',
	'error.tmdb_rate_limited': 'Too many requests right now. Wait a moment and try again.',
	'error.title_not_found': "This title doesn't exist (anymore).",
	'error.query_too_long': 'The search term is too long.',

	'lang.label': 'Language',
	'lang.de': 'Deutsch',
	'lang.en': 'English',

	'placeholder.title': '{page} is coming soon',
	'placeholder.text': "We're building this right now. Check back soon.",
	'placeholder.back': 'Back to home'
};

export default en;
