// Deutsche Texte (Hauptsprache). Neue Schlüssel immer zuerst hier anlegen.
const de = {
	'app.name': 'What Should We Watch?',
	'nav.main': 'Hauptnavigation',
	'nav.home': 'Start',
	'nav.search': 'Suche',
	'nav.groups': 'Gruppen',
	'nav.library': 'Bibliothek',
	'nav.profile': 'Profil',
	'nav.searchAction': 'Suchen',

	'home.title': 'Gleich geht das Licht aus',
	'home.lead':
		'Hier entsteht deine Startseite: Empfehlung für heute Abend, Watchlist und was deine Gruppen gerade abstimmen.',
	'home.serverTitle': 'Verbindung zum Server',
	'home.serverChecking': 'Prüfe Verbindung …',
	'home.serverOk': 'Server erreichbar',
	'home.serverDown': 'Server nicht erreichbar. Läuft PocketBase?',
	'home.serverRetry': 'Erneut prüfen',

	'lang.label': 'Sprache',
	'lang.de': 'Deutsch',
	'lang.en': 'English',

	'placeholder.title': '{page} kommt bald',
	'placeholder.text': 'Daran bauen wir gerade. Schau bald wieder vorbei.',
	'placeholder.back': 'Zur Startseite'
} as const;

export default de;
export type MessageKey = keyof typeof de;
