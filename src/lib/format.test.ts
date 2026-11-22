import { describe, expect, test } from 'vitest';
import { formatDate, formatMonthYear, isoDate } from './format';

// Frontmatter `2026-11-09 00:00:00` is parsed by z.coerce.date() as midnight UTC.
const MIDNIGHT_UTC = new Date('2026-11-09T00:00:00Z');

describe('formatDate', () => {
	test('formats as "Mon D, YYYY"', () => {
		expect(formatDate(MIDNIGHT_UTC)).toBe('Nov 9, 2026');
	});

	test('does not shift to the previous day in timezones west of UTC', () => {
		// The bug this guards against: local-time formatting in UTC−5 would print "Dec 31, 2025".
		expect(formatDate(new Date('2026-01-01T00:00:00Z'))).toBe('Jan 1, 2026');
	});
});

describe('formatMonthYear', () => {
	test('formats as "Mon YYYY"', () => {
		expect(formatMonthYear(MIDNIGHT_UTC)).toBe('Nov 2026');
	});
});

describe('isoDate', () => {
	test('returns YYYY-MM-DD for <time datetime>', () => {
		expect(isoDate(MIDNIGHT_UTC)).toBe('2026-11-09');
	});
});
