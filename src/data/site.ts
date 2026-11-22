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

export const SITE_NAME = 'Michael Frye';

export const NAV_LINKS: readonly NavLink[] = [
	{ label: 'Work', href: '/work/' },
	{ label: 'About', href: '/about/' },
];

export const SOCIAL_LINKS: readonly SocialLink[] = [
	{ label: 'GitHub', href: 'https://github.com/migalf', icon: 'github-logo' },
	{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/fryemike/', icon: 'linkedin-logo' },
];
