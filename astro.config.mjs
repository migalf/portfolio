// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	// Canonical origin: lets Astro build absolute URLs (Astro.site, sitemaps, OG tags).
	site: 'https://www.m1gal.dev',
	// Self-hosted fonts: Astro downloads these at build time and serves them from
	// this site with hashed (long-cacheable) URLs, instead of render-blocking CSS
	// from two third-party origins. Ending `fallbacks` with a generic family makes
	// Astro generate metric-matched fallback faces, so the font swap barely shifts layout.
	fonts: [
		{
			name: 'Satoshi',
			cssVariable: '--font-satoshi',
			provider: fontProviders.fontshare(),
			weights: [400, 500, 700],
			styles: ['normal'],
			fallbacks: ['system-ui', 'sans-serif'],
		},
		{
			name: 'JetBrains Mono',
			cssVariable: '--font-jetbrains-mono',
			provider: fontProviders.google(),
			weights: [400, 500],
			styles: ['normal'],
			subsets: ['latin'],
			fallbacks: ['ui-monospace', 'monospace'],
		},
	],
});
