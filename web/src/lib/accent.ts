// Akzentfarbe der App (Profil → Akzentfarbe). Ersetzt das Bernstein überall: Knöpfe, Auswahl, Sterne,
// Fokusring, Lichtwurf der Leinwand und Startbild. Gespeichert am Konto (users.accent) und zusätzlich auf
// dem Gerät, damit schon das Startbild in der richtigen Farbe erscheint (app.html liest denselben Speicher).
// Alle Farben sind auf dem Saal-Hintergrund und mit ihrer Tinte geprüft (Kontrast mindestens 7,5:1).

export interface Accent {
	key: string;
	/** Hauptfarbe */
	color: string;
	/** Hover des Hauptknopfs */
	hover: string;
	/** Text und Icons auf der Farbe */
	ink: string;
	/** dieselbe Farbe als „R G B“ für Lichtwurf und Schatten */
	rgb: string;
}

export const ACCENTS: Accent[] = [
	{ key: 'bernstein', color: '#f0a64a', hover: '#f6b866', ink: '#2a1606', rgb: '240 166 74' },
	{ key: 'lila', color: '#b79bff', hover: '#cab4ff', ink: '#1c1033', rgb: '183 155 255' },
	{ key: 'rose', color: '#f28fb4', hover: '#f6afca', ink: '#2e0d1b', rgb: '242 143 180' },
	{ key: 'tuerkis', color: '#5ccfc3', hover: '#80dcd3', ink: '#05231f', rgb: '92 207 195' },
	{ key: 'gruen', color: '#9ad27c', hover: '#b3df9b', ink: '#122507', rgb: '154 210 124' },
	{ key: 'blau', color: '#89b3ff', hover: '#a8c7ff', ink: '#0a1832', rgb: '137 179 255' }
];

const STORAGE = 'wsww.accent';

export function currentAccent(): string {
	try {
		return localStorage.getItem(STORAGE) || 'bernstein';
	} catch {
		return 'bernstein';
	}
}

/** Farbe sofort anwenden und auf dem Gerät merken */
export function applyAccent(key: string | null | undefined) {
	const a = ACCENTS.find((x) => x.key === key) ?? ACCENTS[0];
	const s = document.documentElement.style;
	s.setProperty('--amber', a.color);
	s.setProperty('--amber-hover', a.hover);
	s.setProperty('--amber-ink', a.ink);
	s.setProperty('--amber-rgb', a.rgb);
	try {
		localStorage.setItem(STORAGE, a.key);
	} catch {
		/* privater Modus: dann nur für diese Sitzung */
	}
}
