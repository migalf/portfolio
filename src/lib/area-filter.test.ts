import { describe, expect, test } from 'vitest';
import { areaHref, parseArea } from './area-filter';

describe('parseArea', () => {
	test('returns a valid discipline id from the query string', () => {
		expect(parseArea('?area=ml')).toBe('ml');
		expect(parseArea('?foo=1&area=infra')).toBe('infra');
	});

	test('returns null when the parameter is missing or empty', () => {
		expect(parseArea('')).toBeNull();
		expect(parseArea('?area=')).toBeNull();
	});

	test('rejects unknown, mis-cased, or hostile values instead of trusting the URL', () => {
		expect(parseArea('?area=ML')).toBeNull();
		expect(parseArea('?area=quantum')).toBeNull();
		expect(parseArea('?area=%3Cscript%3E')).toBeNull();
		expect(parseArea('?area=__proto__')).toBeNull();
	});
});

describe('areaHref', () => {
	test('builds a shareable link that jumps to the activity list', () => {
		expect(areaHref('math')).toBe('/?area=math#recent');
	});

	test('links to the unfiltered list for "all"', () => {
		expect(areaHref(null)).toBe('/#recent');
	});
});
