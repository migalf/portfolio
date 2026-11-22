/**
 * Scroll-reveal: adds `.visible` to `.reveal` / `.reveal-stagger` elements the
 * first time they enter the viewport. The actual animation lives in CSS
 * (see "Scroll reveal" in src/styles/global.css); this file only flips the class.
 *
 * Why IntersectionObserver instead of a scroll listener: the browser computes
 * intersections off the main thread and calls us only when visibility changes,
 * so there's zero work per scroll frame.
 */

const REVEAL_SELECTOR = '.reveal, .reveal-stagger';

/** Fraction of the element that must be visible before it reveals. */
const VISIBILITY_THRESHOLD = 0.15;

/**
 * Shrinks the viewport's bottom edge by 8% so elements reveal slightly after
 * they peek in, rather than the instant their first pixel appears.
 */
const ROOT_MARGIN = '0px 0px -8% 0px';

export function initReveal(): void {
	const targets = document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR);
	if (targets.length === 0) return;

	// Give each child of a stagger group its index so CSS can delay it: calc(var(--i) * 80ms).
	for (const group of document.querySelectorAll<HTMLElement>('.reveal-stagger')) {
		Array.from(group.children).forEach((child, index) => {
			(child as HTMLElement).style.setProperty('--i', String(index));
		});
	}

	// Very old browsers: show everything rather than leaving content hidden.
	if (!('IntersectionObserver' in window)) {
		targets.forEach((el) => el.classList.add('visible'));
		return;
	}

	const observer = new IntersectionObserver(
		(entries, obs) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				entry.target.classList.add('visible');
				// Reveal once only; stop watching so scrolling back up doesn't re-animate.
				obs.unobserve(entry.target);
			}
		},
		{ threshold: VISIBILITY_THRESHOLD, rootMargin: ROOT_MARGIN },
	);

	targets.forEach((el) => observer.observe(el));
}
