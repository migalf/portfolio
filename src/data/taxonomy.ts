/**
 * Project taxonomy. Content files store short IDs (`discipline: ml`); labels,
 * blurbs and colors live here, so renaming an area is a one-line change.
 * The ID tuples feed z.enum() in src/content.config.ts, which rejects any
 * unknown value at build time.
 */

export const DISCIPLINE_IDS = ['ml', 'systems', 'math', 'infra'] as const;
export type DisciplineId = (typeof DISCIPLINE_IDS)[number];

export interface Discipline {
	readonly label: string;
	readonly blurb: string;
	/** CSS custom property from global.css used for this area's dot/accent. */
	readonly colorVar: `--color-${string}`;
}

export const DISCIPLINES: Readonly<Record<DisciplineId, Discipline>> = {
	ml: {
		label: 'Machine Learning',
		blurb: 'Clustering, simulation, and models that drive real decisions',
		colorVar: '--color-ml',
	},
	systems: {
		label: 'Distributed Systems',
		blurb: 'Parallel pipelines, HPC benchmarking, and why things scale the way they do',
		colorVar: '--color-systems',
	},
	math: {
		label: 'Math & Modeling',
		blurb: 'Dynamical systems, economic models, and numerical methods',
		colorVar: '--color-math',
	},
	infra: {
		label: 'Infrastructure',
		blurb: 'Networking, virtualization, and self-hosted services',
		colorVar: '--color-infra',
	},
};

export const KIND_IDS = ['project', 'research', 'competition'] as const;
export type KindId = (typeof KIND_IDS)[number];

export const KIND_LABELS: Readonly<Record<KindId, string>> = {
	project: 'Project',
	research: 'Research',
	competition: 'Competition',
};
