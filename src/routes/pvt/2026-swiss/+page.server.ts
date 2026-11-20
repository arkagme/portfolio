import type { PageServerLoad } from './$types';

// A private report: served on demand, never prerendered.
export const prerender = false;

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({ 'X-Robots-Tag': 'noindex, nofollow, noarchive' });

	return {};
};
