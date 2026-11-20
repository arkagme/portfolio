import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	PVT_COOKIE,
	PVT_MAX_AGE,
	checkPassword,
	isConfigured,
	makeToken,
	safeNext,
	verifyToken
} from '$lib/server/pvt-auth';

export const prerender = false;

export const load: PageServerLoad = ({ url, cookies }) => {
	const next = safeNext(url.searchParams.get('next'));
	if (verifyToken(cookies.get(PVT_COOKIE))) redirect(303, next);
	return { next, configured: isConfigured() };
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const next = safeNext(String(form.get('next') ?? ''));

		if (!isConfigured()) return fail(503, { error: 'This page is not set up yet.' });

		if (!checkPassword(String(form.get('password') ?? ''))) {
			// A small fixed delay makes guessing slower without any extra state.
			await new Promise((resolve) => setTimeout(resolve, 700));
			return fail(401, { error: 'Wrong password' });
		}

		cookies.set(PVT_COOKIE, makeToken(), {
			path: '/pvt',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: PVT_MAX_AGE
		});
		redirect(303, next);
	}
};
