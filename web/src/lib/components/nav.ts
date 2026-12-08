import type { MessageKey } from '#lib/i18n/de.ts';
import type { IconName } from './Icon.svelte';

export const navItems: { href: string; label: MessageKey; icon: IconName }[] = [
	{ href: '/', label: 'nav.home', icon: 'home' },
	{ href: '/suche', label: 'nav.search', icon: 'search' },
	{ href: '/gruppen', label: 'nav.groups', icon: 'users' },
	{ href: '/bibliothek', label: 'nav.library', icon: 'library' }
];
