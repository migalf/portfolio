import { describe, expect, test } from 'vitest';
import type { DisciplineId } from '../data/taxonomy';
import { countByDiscipline, findNeighbors, selectFeatured, sortByNewest } from './work';

/** Minimal stand-in for CollectionEntry<'work'>; helpers only read these fields. */
interface FakeEntry {
	id: string;
	data: { publishDate: Date; discipline: DisciplineId; featured: boolean };
}

const entry = (
	id: string,
	date: string,
	discipline: DisciplineId = 'ml',
	featured = false,
): FakeEntry => ({ id, data: { publishDate: new Date(date), discipline, featured } });

const OLD = entry('old', '2024-01-01', 'math');
const MID = entry('mid', '2025-06-01', 'ml', true);
const NEW = entry('new', '2026-03-01', 'infra');
const NEWEST_FEATURED = entry('newest-featured', '2026-11-01', 'ml', true);

describe('sortByNewest', () => {
	test('orders entries by publishDate, newest first', () => {
		expect(sortByNewest([OLD, NEW, MID]).map((e) => e.id)).toEqual(['new', 'mid', 'old']);
	});

	test('returns a new array and leaves the input untouched', () => {
		const input = [OLD, NEW];
		const result = sortByNewest(input);
		expect(result).not.toBe(input);
		expect(input.map((e) => e.id)).toEqual(['old', 'new']);
	});
});

describe('countByDiscipline', () => {
	test('counts entries per discipline and zero-fills empty ones', () => {
		expect(countByDiscipline([OLD, MID, NEW, NEWEST_FEATURED])).toEqual({
			ml: 2,
			systems: 0,
			math: 1,
			infra: 1,
		});
	});

	test('returns all zeros for no entries', () => {
		expect(countByDiscipline([])).toEqual({ ml: 0, systems: 0, math: 0, infra: 0 });
	});
});

describe('selectFeatured', () => {
	test('returns featured entries newest first', () => {
		const result = selectFeatured([OLD, MID, NEWEST_FEATURED, NEW], 2);
		expect(result.map((e) => e.id)).toEqual(['newest-featured', 'mid']);
	});

	test('pads with the newest non-featured entries when too few are featured', () => {
		const result = selectFeatured([OLD, MID, NEW], 2);
		expect(result.map((e) => e.id)).toEqual(['mid', 'new']);
	});

	test('never returns more than the limit', () => {
		expect(selectFeatured([OLD, MID, NEW, NEWEST_FEATURED], 1)).toHaveLength(1);
	});

	test('returns everything available when there are fewer entries than the limit', () => {
		expect(selectFeatured([OLD], 3).map((e) => e.id)).toEqual(['old']);
	});
});

describe('findNeighbors', () => {
	// Newest → oldest: newest-featured, new, mid, old
	const all = [OLD, MID, NEW, NEWEST_FEATURED];

	test('returns the next-newer and next-older entries by date', () => {
		const { newer, older } = findNeighbors(all, 'new');
		expect(newer?.id).toBe('newest-featured');
		expect(older?.id).toBe('mid');
	});

	test('has no newer entry for the newest, and no older entry for the oldest', () => {
		expect(findNeighbors(all, 'newest-featured').newer).toBeNull();
		expect(findNeighbors(all, 'old').older).toBeNull();
	});

	test('returns nulls for an unknown id', () => {
		expect(findNeighbors(all, 'missing')).toEqual({ newer: null, older: null });
	});
});
