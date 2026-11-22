/**
 * Helpers for the `work` content collection.
 *
 * Typed against the minimal fields each helper reads (not CollectionEntry<'work'>)
 * so they run in Vitest without Astro's virtual `astro:content` module, and so
 * the real entries — which have more fields — still type-check as inputs.
 * None of these mutate their input.
 */

import { DISCIPLINE_IDS, type DisciplineId } from '../data/taxonomy';

interface Dated {
	readonly data: { readonly publishDate: Date };
}

interface Categorized {
	readonly data: { readonly discipline: DisciplineId };
}

interface Featurable extends Dated {
	readonly data: { readonly publishDate: Date; readonly featured: boolean };
}

/** Newest first. Copies before sorting because Array.prototype.sort mutates in place. */
export function sortByNewest<T extends Dated>(entries: readonly T[]): T[] {
	return [...entries].sort((a, b) => b.data.publishDate.valueOf() - a.data.publishDate.valueOf());
}

/** Entry count for every discipline, including zeros, so the UI can render all areas. */
export function countByDiscipline<T extends Categorized>(
	entries: readonly T[],
): Record<DisciplineId, number> {
	const zeroed = Object.fromEntries(DISCIPLINE_IDS.map((id) => [id, 0])) as Record<DisciplineId, number>;
	return entries.reduce(
		(counts, { data }) => ({ ...counts, [data.discipline]: counts[data.discipline] + 1 }),
		zeroed,
	);
}

export interface Neighbors<T> {
	/** The next-newer entry, or null if this is the newest. */
	readonly newer: T | null;
	/** The next-older entry, or null if this is the oldest. */
	readonly older: T | null;
}

/** Chronological neighbours of entry `id`, for "newer / older project" links. */
export function findNeighbors<T extends Dated & { readonly id: string }>(
	entries: readonly T[],
	id: string,
): Neighbors<T> {
	const newest = sortByNewest(entries);
	const index = newest.findIndex((e) => e.id === id);
	if (index === -1) return { newer: null, older: null };
	return {
		newer: newest[index - 1] ?? null,
		older: newest[index + 1] ?? null,
	};
}

/**
 * Up to `limit` entries for the homepage's featured slots: featured ones first
 * (newest first), then padded with the newest non-featured ones so a slot is
 * never left empty just because too few entries are flagged.
 */
export function selectFeatured<T extends Featurable>(entries: readonly T[], limit: number): T[] {
	const newest = sortByNewest(entries);
	const featured = newest.filter((e) => e.data.featured);
	const others = newest.filter((e) => !e.data.featured);
	return [...featured, ...others].slice(0, limit);
}
