import PocketBase from 'pocketbase';
import { PUBLIC_POCKETBASE_URL } from '$app/env/public';

/** Adresse des PocketBase-Servers (siehe src/env.ts und .env). */
export const pocketbaseUrl: string = PUBLIC_POCKETBASE_URL;

export const pb = new PocketBase(pocketbaseUrl);
