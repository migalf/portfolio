import type { iconPaths } from '../components/IconPaths';

/** Single source of truth for site-wide links, shared by Nav and Footer. */

export type IconName = keyof typeof iconPaths;

export interface NavLink {
	label: string;
	href: string;
}

export interface SocialLink extends NavLink {
	icon: IconName;
}

export const SITE_NAME = 'michael.frye';

export interface Photo {
	readonly src: string;
	readonly alt: string;
}

/**
 * Headshot for the About page. null renders an "MF" monogram instead.
 * To add yours: put the file in public/assets/ (e.g. headshot.jpg, ~800×1000)
 * and set { src: '/assets/headshot.jpg', alt: 'Michael Frye' }.
 */
export const HEADSHOT: Photo | null = null;

export const NAV_LINKS: readonly NavLink[] = [
	{ label: 'Work', href: '/work/' },
	{ label: 'About', href: '/about/' },
];

export const SOCIAL_LINKS: readonly SocialLink[] = [
	{ label: 'GitHub', href: 'https://github.com/migalf', icon: 'github-logo' },
	{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/fryemike/', icon: 'linkedin-logo' },
];
