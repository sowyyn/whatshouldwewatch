import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_POCKETBASE_URL: {
		description: 'Adresse des PocketBase-Servers (lokal http://127.0.0.1:8090, produktiv die Tailscale-Funnel-Adresse).',
		// Statische App ohne Server: der Wert wird beim Build eingebaut.
		public: true,
		static: true,
		schema: (value) => value || 'http://127.0.0.1:8090'
	}
});
