/**
 * Date formatting for content dates.
 *
 * Frontmatter dates like `2026-11-09 00:00:00` are parsed as midnight UTC.
 * Formatting them in the viewer's local timezone would show the previous day
 * for anyone west of UTC, so every formatter here pins timeZone to UTC: the
 * value is treated as a calendar date, not an instant.
 */

// Built once and reused; constructing Intl formatters is comparatively expensive.
const FULL_DATE = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	year: 'numeric',
	timeZone: 'UTC',
});

const MONTH_YEAR = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	year: 'numeric',
	timeZone: 'UTC',
});

/** "Nov 9, 2026" */
export function formatDate(date: Date): string {
	return FULL_DATE.format(date);
}

/** "Nov 2026" */
export function formatMonthYear(date: Date): string {
	return MONTH_YEAR.format(date);
}

/** "2026-11-09", for machine-readable <time datetime="…">. */
export function isoDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}
