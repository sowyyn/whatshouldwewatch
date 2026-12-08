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

	'home.greeting': 'Hallo {name}',
	'home.lead':
		'Hier entsteht deine Startseite: Empfehlung für heute Abend, Watchlist und was deine Gruppen gerade abstimmen.',
	'home.serverTitle': 'Verbindung zum Server',
	'home.serverChecking': 'Prüfe Verbindung …',
	'home.serverOk': 'Server erreichbar',
	'home.serverDown': 'Server nicht erreichbar. Läuft PocketBase?',
	'home.serverRetry': 'Erneut prüfen',

	'welcome.title': 'Nur mit Einladung',
	'welcome.text':
		'What Should We Watch? ist privat. Hol dir einen Einladungslink von jemandem aus deinem Freundeskreis, dann bist du in einer Minute dabei.',
	'welcome.hasLink': 'Du hattest schon einen Anmeldelink? Öffne ihn einfach noch einmal.',

	'invite.title': 'Du bist eingeladen',
	'invite.lead': 'Wie sollen dich die anderen sehen? Dein Name erscheint in Gruppen und Abstimmungen.',
	'invite.nameLabel': 'Dein Name',
	'invite.namePlaceholder': 'z. B. Lisa',
	'invite.submit': 'Los geht’s',
	'invite.working': 'Einen Moment …',
	'invite.alreadyIn': 'Du bist schon angemeldet, als {name}. Diese Einladung kannst du an jemand anderen weitergeben.',
	'invite.toHome': 'Zur Startseite',

	'saveLink.title': 'Speicher dir diesen Link',
	'saveLink.lead':
		'Das ist dein persönlicher Schlüssel, ein Passwort gibt es nicht. Mit dem Link kommst du jederzeit wieder rein, auch auf einem anderen Gerät.',
	'saveLink.warning': 'Behalte ihn für dich: Wer den Link hat, ist du.',
	'saveLink.continue': 'Gespeichert, weiter',

	'login.working': 'Du wirst angemeldet …',
	'login.title': 'Das hat nicht geklappt',

	'error.invite_missing': 'In diesem Link fehlt die Einladung. Prüf, ob du ihn vollständig kopiert hast.',
	'error.invite_invalid': 'Diese Einladung gibt es nicht. Prüf, ob du den Link vollständig kopiert hast.',
	'error.invite_used': 'Diese Einladung wurde schon benutzt. Frag nach einer neuen.',
	'error.invite_expired': 'Diese Einladung ist abgelaufen (sie gilt 7 Tage). Frag nach einer neuen.',
	'error.name_invalid': 'Bitte gib einen Namen mit 1 bis 40 Zeichen ein.',
	'error.key_missing': 'In diesem Link fehlt dein Schlüssel. Prüf, ob du ihn vollständig kopiert hast.',
	'error.key_invalid':
		'Dieser Anmeldelink gilt nicht mehr. Vielleicht wurde ein neuer erzeugt. Frag den Admin nach einem neuen Link.',
	'error.network': 'Keine Verbindung zum Server. Prüf deine Internetverbindung und versuch es noch einmal.',
	'error.unknown': 'Da ist etwas schiefgelaufen. Versuch es bitte noch einmal.',

	'profile.title': 'Profil',
	'profile.nameLabel': 'Anzeigename',
	'profile.save': 'Speichern',
	'profile.saved': 'Gespeichert',
	'profile.linkTitle': 'Dein Anmeldelink',
	'profile.linkLead':
		'Öffne ihn auf einem anderen Gerät oder scanne den QR-Code, um dich dort anzumelden. Wer den Link hat, ist du.',
	'profile.linkShow': 'Link anzeigen',
	'profile.linkHide': 'Link verbergen',
	'profile.linkMissing': 'Auf diesem Gerät ist dein Link nicht gespeichert. Erzeug einen neuen.',
	'profile.rotate': 'Neuen Link erzeugen',
	'profile.rotateConfirm': 'Dein bisheriger Link funktioniert danach nicht mehr. Neuen Link erzeugen?',
	'profile.inviteTitle': 'Jemanden einladen',
	'profile.inviteLead': 'Der Link gilt 7 Tage und nur für eine Person.',
	'profile.inviteNoteLabel': 'Für wen? (nur für dich)',
	'profile.inviteNotePlaceholder': 'z. B. Tom',
	'profile.inviteCreate': 'Einladung erstellen',
	'profile.inviteReady': 'Einladung für {note} ist bereit',
	'profile.inviteReadyNoNote': 'Einladung ist bereit',
	'profile.inviteShareTitle': 'Einladung zu What Should We Watch?',
	'profile.logout': 'Abmelden',
	'profile.logoutConfirm':
		'Auf diesem Gerät abmelden? Du kommst nur mit deinem Anmeldelink wieder rein, speicher ihn vorher.',

	'share.copy': 'Kopieren',
	'share.copied': 'Kopiert',
	'share.share': 'Teilen',
	'share.qrHint': 'Mit der Handykamera scannen',

	'search.label': 'Filme und Serien suchen',
	'search.placeholder': 'Film oder Serie suchen …',
	'search.hint': 'Tipp einen Titel ein, z. B. „Dune“ oder „The Bear“.',
	'search.loading': 'Suche läuft …',
	'search.empty': 'Nichts gefunden für „{q}“. Vielleicht anders geschrieben?',
	'search.results': 'Suchergebnisse',
	'search.more': 'Mehr laden',

	'title.movie': 'Film',
	'title.series': 'Serie',
	'title.minutes': '{m} Min',
	'title.hoursMinutes': '{h} Std {m} Min',
	'title.season': '{n} Staffel',
	'title.seasons': '{n} Staffeln',
	'title.tmdbRating': 'bei TMDB · {n} Stimmen',
	'title.posterAlt': 'Poster von {title}',
	'title.noOverview': 'Zu diesem Titel gibt es noch keine Beschreibung.',
	'title.genres': 'Genres',
	'title.directedBy': 'Regie',
	'title.createdBy': 'Erfunden von',
	'title.episodesLabel': 'Folgen',
	'title.perEpisode': 'je ca. {m} Min',
	'title.cast': 'Besetzung',

	'person.badge': 'Person',
	'person.photoAlt': 'Foto von {name}',
	'person.acting': 'Schauspiel',
	'person.directing': 'Regie',
	'person.writing': 'Drehbuch',
	'person.production': 'Produktion',
	'person.born': 'Geboren am {date} ({age} Jahre)',
	'person.lived': '{born} – {died} ({age} Jahre)',
	'person.more': 'Weiterlesen',
	'person.less': 'Weniger anzeigen',
	'person.knownFor': 'Bekannt für',
	'person.credits': 'Filmografie',
	'person.filterAll': 'Alle',
	'person.filterMovies': 'Filme',
	'person.filterSeries': 'Serien',
	'person.episodes': '{n} Folgen',
	'person.showAll': 'Alle {n} anzeigen',

	'tmdb.credit': 'Film- und Seriendaten und Bilder von TMDB (The Movie Database). Diese App nutzt TMDB und die TMDB-APIs, ist aber nicht von TMDB unterstützt, zertifiziert oder anderweitig genehmigt.',

	'error.tmdb_not_configured': 'Die Filmdatenbank ist noch nicht eingerichtet (TMDB-Schlüssel fehlt auf dem Server).',
	'error.tmdb_unavailable': 'Die Filmdatenbank antwortet gerade nicht. Versuch es gleich noch einmal.',
	'error.tmdb_rate_limited': 'Gerade kommen zu viele Anfragen. Warte kurz und versuch es noch einmal.',
	'error.title_not_found': 'Diesen Titel gibt es nicht (mehr).',
	'error.query_too_long': 'Der Suchbegriff ist zu lang.',

	'lang.label': 'Sprache',
	'lang.de': 'Deutsch',
	'lang.en': 'English',

	'placeholder.title': '{page} kommt bald',
	'placeholder.text': 'Daran bauen wir gerade. Schau bald wieder vorbei.',
	'placeholder.back': 'Zur Startseite'
} as const;

export default de;
export type MessageKey = keyof typeof de;
