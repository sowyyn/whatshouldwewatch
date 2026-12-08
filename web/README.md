# web – Oberfläche

SvelteKit + TypeScript, als statische Single-Page-App gebaut (adapter-static) und als PWA installierbar.
Start, Befehle und Deploy stehen im [README im Hauptordner](../README.md).

- Design-Tokens: `src/lib/styles/global.css` (Werte aus `DESIGN.md`)
- Texte: `src/lib/i18n/de.ts` (zuerst) und `en.ts`; im Code `t('schlüssel')`
- PocketBase-Client: `src/lib/pocketbase.ts` (Adresse aus `PUBLIC_POCKETBASE_URL`)
