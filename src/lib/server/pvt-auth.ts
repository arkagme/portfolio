import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';

/**
 * Password gate for the private /pvt pages.
 *
 * The password lives in the PVT_PASSWORD environment variable (Vercel project settings, or .env locally).
 * A successful login sets an httpOnly cookie holding an expiry and an HMAC of it keyed by the password,
 * so changing the password signs everyone out. With no password configured, nobody gets in.
 */
export const PVT_COOKIE = 'pvt_session';
export const PVT_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

let warnedShort = false;

function password(): string | null {
	const value = env.PVT_PASSWORD?.trim();
	if (!value) return null;
	if (value.length < 10 && !warnedShort) {
		warnedShort = true;
		console.warn(
			`[pvt] PVT_PASSWORD is only ${value.length} characters; a longer one (10+) is much harder to guess.`
		);
	}
	return value;
}

export function isConfigured(): boolean {
	return password() !== null;
}

function sign(payload: string, key: string): string {
	return createHmac('sha256', key).update(payload).digest('base64url');
}

export function makeToken(now = Date.now()): string {
	const key = password();
	if (!key) throw new Error('PVT_PASSWORD is not configured');
	const payload = `v1.${Math.floor(now / 1000) + PVT_MAX_AGE}`;
	return `${payload}.${sign(payload, key)}`;
}

export function verifyToken(token: string | undefined, now = Date.now()): boolean {
	const key = password();
	if (!key || !token) return false;
	const [version, expiry, signature] = token.split('.');
	if (version !== 'v1' || !expiry || !signature) return false;
	const expiresAt = Number(expiry);
	if (!Number.isFinite(expiresAt) || expiresAt * 1000 < now) return false;
	const expected = Buffer.from(sign(`v1.${expiry}`, key));
	const given = Buffer.from(signature);
	return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Constant-time comparison: both sides are hashed to equal length first. */
export function checkPassword(input: string): boolean {
	const key = password();
	if (!key) return false;
	const digest = (value: string) => createHmac('sha256', 'pvt-compare').update(value).digest();
	return timingSafeEqual(digest(input), digest(key));
}

/** Only ever redirect back into /pvt, never to another site or to the login page itself. */
export function safeNext(next: string | null | undefined): string {
	if (next && /^\/pvt\/[A-Za-z0-9/-]*$/.test(next) && !next.startsWith('/pvt/login')) return next;
	return '/pvt/2026';
}
