import { describe, expect, test } from 'vitest';
import { classify } from '../lib/linalg';
import { FIELD_SCHEDULE } from './hero-field';

describe('FIELD_SCHEDULE', () => {
	test('tours the intended regimes in order', () => {
		// If a matrix entry is mistyped, the homepage would quietly show the wrong
		// phase portrait (and caption). This pins the story the hero tells.
		expect(FIELD_SCHEDULE.regimes.map((m) => classify(m))).toEqual([
			'spiral-sink',
			'center',
			'saddle',
			'node-sink',
		]);
	});

	test('has positive hold and morph durations', () => {
		expect(FIELD_SCHEDULE.holdSeconds).toBeGreaterThan(0);
		expect(FIELD_SCHEDULE.morphSeconds).toBeGreaterThan(0);
	});
});
