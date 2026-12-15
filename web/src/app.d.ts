// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	/** Versionsnummer aus package.json (vite.config.ts) */
	const __APP_VERSION__: string;
	/** Tag des Builds, YYYY-MM-DD */
	const __BUILD_DATE__: string;
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
