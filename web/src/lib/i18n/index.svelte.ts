import de, { type MessageKey } from './de';
import en from './en';

export type Locale = 'de' | 'en';
export const locales: Locale[] = ['de', 'en'];

const dictionaries: Record<Locale, Partial<Record<MessageKey, string>>> = { de, en };
const STORAGE_KEY = 'wsww.locale';

function detectLocale(): Locale {
	const saved = localStorage.getItem(STORAGE_KEY);
	if (saved === 'de' || saved === 'en') return saved;
	return navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en';
}

let current = $state<Locale>(detectLocale());
document.documentElement.lang = current;

export const i18n = {
	get locale(): Locale {
		return current;
	},
	set locale(value: Locale) {
		current = value;
		localStorage.setItem(STORAGE_KEY, value);
		document.documentElement.lang = value;
	}
};

/** Übersetzt einen Schlüssel; `{name}` im Text wird durch vars.name ersetzt. */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
	let text = dictionaries[current][key] ?? de[key];
	if (vars) {
		for (const [name, value] of Object.entries(vars)) {
			text = text.replaceAll(`{${name}}`, String(value));
		}
	}
	return text;
}

/** Fehlermeldung zu einem Fehlercode vom Server; unbekannte Codes ergeben „Unbekannter Fehler“ */
export function errorText(code: string): string {
	const key = `error.${code}` as MessageKey;
	return key in de ? t(key) : t('error.unknown');
}
