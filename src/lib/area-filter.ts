/**
 * URL state for the homepage "Recent activity" filter: `/?area=ml#recent`.
 *
 * The query string is user-controlled input, so it's validated against the
 * known discipline IDs; anything else means "show all".
 */

import { DISCIPLINE_IDS, type DisciplineId } from '../data/taxonomy';

export const AREA_PARAM = 'area';
export const ACTIVITY_ANCHOR = 'recent';

/** Type guard: narrows an arbitrary string to a DisciplineId. */
export function isDisciplineId(value: string): value is DisciplineId {
	// includes() on the tuple, not `value in DISCIPLINES`, so "__proto__"/"toString" can't sneak through.
	return (DISCIPLINE_IDS as readonly string[]).includes(value);
}

/** The selected area from a search string like "?area=ml", or null for "all". */
export function parseArea(search: string): DisciplineId | null {
	const value = new URLSearchParams(search).get(AREA_PARAM);
	return value !== null && isDisciplineId(value) ? value : null;
}

/** Shareable link to the activity list filtered to `area` (null = all). */
export function areaHref(area: DisciplineId | null): string {
	return area ? `/?${AREA_PARAM}=${area}#${ACTIVITY_ANCHOR}` : `/#${ACTIVITY_ANCHOR}`;
}
