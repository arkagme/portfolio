import { redirect, type Handle } from '@sveltejs/kit';
import { PVT_COOKIE, verifyToken } from '$lib/server/pvt-auth';

const isPrivate = (path: string) => path === '/pvt' || path.startsWith('/pvt/');
const isLogin = (path: string) => path === '/pvt/login' || path.startsWith('/pvt/login/');

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	if (!isPrivate(path)) return resolve(event);

	// Every private page (and its __data.json) needs a valid session; only the login page is open.
	if (!isLogin(path) && !verifyToken(event.cookies.get(PVT_COOKIE))) {
		const page = path.replace(/\/__data\.json$/, '');
		redirect(303, `/pvt/login?next=${encodeURIComponent(page)}`);
	}

	const response = await resolve(event);
	response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
	response.headers.set('Cache-Control', 'private, no-store');
	return response;
};
