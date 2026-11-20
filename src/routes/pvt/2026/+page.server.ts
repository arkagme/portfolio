import type { PageServerLoad } from './$types';
import yearData from '$lib/data/year-2026.json';

// A private report: rendered per request behind the /pvt password gate (src/hooks.server.ts).
export const prerender = false;

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({ 'X-Robots-Tag': 'noindex, nofollow, noarchive' });

	// Loaded on the server so the data only reaches signed-in visitors.
	return { year: yearData };
};
