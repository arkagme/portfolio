/**
 * The one place that holds the reporting period: 1 December 2025 to
 * 26 December 2026. The data itself arrives from +page.server.ts.
 */

export const DAY_MS = 86_400_000;

export const PERIOD_START = Date.UTC(2025, 11, 1);
export const PERIOD_END = Date.UTC(2026, 11, 26);

/** The number of calendar days in the period, inclusive: 391. */
export const PERIOD_DAYS = Math.round((PERIOD_END - PERIOD_START) / DAY_MS) + 1;

/** Monday-start weeks spanned by the period: 56. */
export const PERIOD_WEEKS = Math.ceil(PERIOD_DAYS / 7);

/** Zero-based month and year the period opens on: December 2025. */
export const FIRST_MONTH = 11;
export const FIRST_YEAR = 2025;

/** The number of calendar months the period touches, inclusive: 13. */
export const PERIOD_MONTHS =
	(new Date(PERIOD_END).getUTCFullYear() - new Date(PERIOD_START).getUTCFullYear()) * 12 +
	(new Date(PERIOD_END).getUTCMonth() - new Date(PERIOD_START).getUTCMonth()) +
	1;

export const PERIOD_DAYS_LABEL = '1 December 2025 to 26 December 2026';
export const PERIOD_MONTHS_LABEL = 'December 2025 to December 2026';
