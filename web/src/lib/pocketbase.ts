import PocketBase from 'pocketbase';
import { PUBLIC_POCKETBASE_URL } from '$app/env/public';

/** Adresse des PocketBase-Servers (siehe src/env.ts und .env). */
// „same-origin“: PocketBase liefert die App selbst aus, also dieselbe Adresse wie die Seite.
// (Bewusst kein „/“: Git Bash unter Windows schreibt „/“ beim Bauen in einen Windows-Pfad um.)
export const pocketbaseUrl: string = PUBLIC_POCKETBASE_URL === 'same-origin' ? '/' : PUBLIC_POCKETBASE_URL;

export const pb = new PocketBase(pocketbaseUrl);
