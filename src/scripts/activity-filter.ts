/**
 * Progressive enhancement for the homepage "Recent activity" filter.
 *
 * Without JS: chips and area cards are plain links to `/?area=…#recent`, and the
 * list shows everything (a static build can't read the query string).
 * With JS: the filter applies on load from the URL, and clicks filter in place,
 * updating the URL with replaceState so it's shareable but doesn't flood history.
 */

import { DISCIPLINES, type DisciplineId } from '../data/taxonomy';
import { ACTIVITY_ANCHOR, areaHref, isDisciplineId, parseArea } from '../lib/area-filter';

interface ActivityElements {
	section: HTMLElement;
	chips: HTMLAnchorElement[];
	rows: HTMLElement[];
	empty: HTMLElement | null;
	status: HTMLElement | null;
}

function findElements(): ActivityElements | null {
	const section = document.getElementById(ACTIVITY_ANCHOR);
	if (!section) return null;
	return {
		section,
		chips: Array.from(section.querySelectorAll<HTMLAnchorElement>('[data-filter-chip]')),
		rows: Array.from(section.querySelectorAll<HTMLElement>('[data-discipline]')),
		empty: section.querySelector<HTMLElement>('[data-activity-empty]'),
		status: section.querySelector<HTMLElement>('[data-activity-status]'),
	};
}

/** Text for the polite live region, e.g. "Showing 1 project in Machine Learning". */
function statusText(visible: number, area: DisciplineId | null): string {
	const noun = visible === 1 ? 'project' : 'projects';
	return area
		? `Showing ${visible} ${noun} in ${DISCIPLINES[area].label}`
		: `Showing all ${visible} ${noun}`;
}

function applyFilter(els: ActivityElements, area: DisciplineId | null): void {
	let visible = 0;
	for (const row of els.rows) {
		const matches = area === null || row.dataset.discipline === area;
		row.hidden = !matches;
		if (matches) visible++;
	}

	for (const chip of els.chips) {
		const chipArea = chip.dataset.area || null;
		if (chipArea === area) chip.setAttribute('aria-current', 'true');
		else chip.removeAttribute('aria-current');
	}

	if (els.empty) els.empty.hidden = visible > 0;
	if (els.status) els.status.textContent = statusText(visible, area);
}

/** Reads the target area from a link's data-area ("" means all). Rejects unknown values. */
function areaFromLink(link: HTMLAnchorElement): DisciplineId | null | undefined {
	const raw = link.dataset.area;
	if (raw === undefined) return undefined; // not a filter link
	if (raw === '') return null;
	return isDisciplineId(raw) ? raw : undefined;
}

export function initActivityFilter(): void {
	const els = findElements();
	if (!els) return;

	applyFilter(els, parseArea(window.location.search));

	// One delegated listener handles filter chips and the "Explore by area" cards.
	document.addEventListener('click', (event) => {
		// Let modified clicks (new tab, etc.) behave like normal links.
		if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) {
			return;
		}
		const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-area]');
		if (!link) return;

		const area = areaFromLink(link);
		if (area === undefined) return;

		event.preventDefault();
		applyFilter(els, area);
		window.history.replaceState(null, '', areaHref(area));

		// Area cards live above the list, so bring the list into view for them.
		if (!els.section.contains(link)) {
			const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			els.section.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
		}
	});
}
