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

	'home.title': 'Lights are about to go down',
	'home.lead':
		"Your home screen is on its way: tonight's pick, your watchlist and what your groups are voting on.",
	'home.serverTitle': 'Server connection',
	'home.serverChecking': 'Checking connection …',
	'home.serverOk': 'Server reachable',
	'home.serverDown': 'Server not reachable. Is PocketBase running?',
	'home.serverRetry': 'Check again',

	'lang.label': 'Language',
	'lang.de': 'Deutsch',
	'lang.en': 'English',

	'placeholder.title': '{page} is coming soon',
	'placeholder.text': "We're building this right now. Check back soon.",
	'placeholder.back': 'Back to home'
};

export default en;
