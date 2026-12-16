// Akzentfarbe der App (Profil → Akzentfarbe). Ersetzt das Bernstein überall: Knöpfe, Auswahl, Sterne,
// Fokusring, Lichtwurf der Leinwand und Startbild. Gespeichert am Konto (users.accent) und zusätzlich auf
// dem Gerät, damit schon das Startbild in der richtigen Farbe erscheint (app.html liest denselben Speicher).
// Alle Farben sind auf ihrem Saal-Hintergrund und mit ihrer Tinte geprüft (Kontrast mindestens 7,5:1);
// Grautext auf Hintergrund 9:1, heller Text auf Flächen ≥ 14,6:1 – wie beim Samt-Saal.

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
	/** passende Saal-Familie (Hintergrund, Flächen, Linien, Text): gleiche Helligkeit und Kontraste wie der
	 *  Samt-Saal, nur im Farbton der Akzentfarbe, damit sich nichts beißt (berechnet in OKLCH) */
	room: { ground: string; groundRgb: string; velvet: string; velvetLine: string; screen: string; mute: string; faint: string };
}

export const ACCENTS: Accent[] = [
	{ key: 'bernstein', color: '#f0a64a', hover: '#f6b866', ink: '#2a1606', rgb: '240 166 74', room: { ground: '#140a0e', groundRgb: '20 10 14', velvet: '#2e1119', velvetLine: '#4a1e2a', screen: '#f4efe8', mute: '#bfada6', faint: '#8f7b74' } },
	{ key: 'lila', color: '#b79bff', hover: '#cab4ff', ink: '#1c1033', rgb: '183 155 255', room: { ground: '#0e0c14', groundRgb: '14 12 20', velvet: '#1d182d', velvetLine: '#312848', screen: '#f0eff5', mute: '#b2afbd', faint: '#817e8d' } },
	{ key: 'rose', color: '#f28fb4', hover: '#f6afca', ink: '#2e0d1b', rgb: '242 143 180', room: { ground: '#140a0e', groundRgb: '20 10 14', velvet: '#2d111c', velvetLine: '#491e2f', screen: '#f6edf0', mute: '#beacb2', faint: '#8e7a80' } },
	{ key: 'tuerkis', color: '#5ccfc3', hover: '#80dcd3', ink: '#05231f', rgb: '92 207 195', room: { ground: '#070f0e', groundRgb: '7 15 14', velvet: '#05211e', velvetLine: '#093632', screen: '#ebf1f0', mute: '#a7b5b3', faint: '#748482' } },
	{ key: 'gruen', color: '#9ad27c', hover: '#b3df9b', ink: '#122507', rgb: '154 210 124', room: { ground: '#0b0f09', groundRgb: '11 15 9', velvet: '#151f0f', velvetLine: '#24341b', screen: '#eef1ec', mute: '#adb4aa', faint: '#7b8378' } },
	{ key: 'blau', color: '#89b3ff', hover: '#a8c7ff', ink: '#0a1832', rgb: '137 179 255', room: { ground: '#0a0e14', groundRgb: '10 14 20', velvet: '#121c2e', velvetLine: '#1f2e4a', screen: '#edf0f6', mute: '#abb2be', faint: '#79808d' } }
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
	s.setProperty('--ground', a.room.ground);
	s.setProperty('--ground-rgb', a.room.groundRgb);
	s.setProperty('--velvet', a.room.velvet);
	s.setProperty('--velvet-line', a.room.velvetLine);
	s.setProperty('--screen', a.room.screen);
	s.setProperty('--mute', a.room.mute);
	s.setProperty('--faint', a.room.faint);
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', a.room.ground);
	try {
		localStorage.setItem(STORAGE, a.key);
	} catch {
		/* privater Modus: dann nur für diese Sitzung */
	}
}
