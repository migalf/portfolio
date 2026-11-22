import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { DISCIPLINE_IDS, KIND_IDS } from './data/taxonomy';

export const collections = {
	work: defineCollection({
		// Load Markdown files in the src/content/work directory.
		loader: glob({ base: './src/content/work', pattern: '**/*.md' }),
		schema: z.object({
			title: z.string(),
			description: z.string(),
			publishDate: z.coerce.date(),
			tags: z.array(z.string()),
			img: z.string(),
			img_alt: z.string().optional(),
			/** Area of work; drives "Explore by area" grouping and the colored dot. */
			discipline: z.enum(DISCIPLINE_IDS),
			/** What sort of thing this is, shown as a small label on cards. */
			kind: z.enum(KIND_IDS),
			/** Featured entries get the large cards at the top of the homepage. */
			featured: z.boolean().default(false),
		}),
	}),
};
