/**
 * Minimal 2×2 linear algebra for the homepage vector field (dx/dt = A·x).
 *
 * Pure functions only — no DOM — so everything here is unit-testable.
 * For a 2×2 matrix the characteristic polynomial is
 *     λ² − tr(A)·λ + det(A) = 0
 * so trace, determinant and the quadratic formula are all we need.
 */

/** Row-major 2×2 matrix: [a, b, c, d] means [[a, b], [c, d]]. */
export type Mat2 = readonly [number, number, number, number];

export type Eigenvalues =
	| { readonly kind: 'real'; readonly l1: number; readonly l2: number }
	| { readonly kind: 'complex'; readonly re: number; readonly im: number };

/**
 * Qualitative behaviour of trajectories near the origin. These are the regions
 * of the classic trace–determinant plane.
 */
export type Regime =
	| 'spiral-sink'
	| 'spiral-source'
	| 'center'
	| 'saddle'
	| 'node-sink'
	| 'node-source'
	| 'degenerate';

export const REGIME_LABELS: Readonly<Record<Regime, string>> = {
	'spiral-sink': 'stable spiral',
	'spiral-source': 'unstable spiral',
	center: 'center',
	saddle: 'saddle',
	'node-sink': 'stable node',
	'node-source': 'unstable node',
	degenerate: 'degenerate',
};

/** Tolerance for treating a quantity as zero when classifying. */
const DEFAULT_EPSILON = 1e-3;

export function trace([a, , , d]: Mat2): number {
	return a + d;
}

export function determinant([a, b, c, d]: Mat2): number {
	return a * d - b * c;
}

/** A·(x, y). Returns a new tuple; called per particle per frame. */
export function apply([a, b, c, d]: Mat2, x: number, y: number): [number, number] {
	return [a * x + b * y, c * x + d * y];
}

/** Entry-wise linear interpolation: (1 − t)·from + t·to. */
export function lerpMat(from: Mat2, to: Mat2, t: number): Mat2 {
	const mix = (i: 0 | 1 | 2 | 3): number => from[i] + (to[i] - from[i]) * t;
	return [mix(0), mix(1), mix(2), mix(3)];
}

/** Eigenvalues from the quadratic formula on λ² − tr·λ + det = 0. */
export function eigenvalues(m: Mat2): Eigenvalues {
	const tr = trace(m);
	const disc = tr * tr - 4 * determinant(m);

	if (disc < 0) {
		return { kind: 'complex', re: tr / 2, im: Math.sqrt(-disc) / 2 };
	}
	const root = Math.sqrt(disc);
	return { kind: 'real', l1: (tr + root) / 2, l2: (tr - root) / 2 };
}

/** Classify the phase portrait using only the signs of tr, det and the discriminant. */
export function classify(m: Mat2, epsilon: number = DEFAULT_EPSILON): Regime {
	const tr = trace(m);
	const det = determinant(m);
	const disc = tr * tr - 4 * det;

	// Opposite-sign real eigenvalues: in along one eigenvector, out along the other.
	if (det < -epsilon) return 'saddle';
	// det ≈ 0 (a zero eigenvalue) or Δ ≈ 0 (repeated eigenvalue): boundary cases.
	if (Math.abs(det) <= epsilon || Math.abs(disc) <= epsilon) return 'degenerate';

	if (disc < 0) {
		// Complex pair: rotation. Real part decides whether orbits shrink or grow.
		if (Math.abs(tr) <= epsilon) return 'center';
		return tr < 0 ? 'spiral-sink' : 'spiral-source';
	}
	// Two distinct same-sign real eigenvalues.
	return tr < 0 ? 'node-sink' : 'node-source';
}

/** Cubic ease-in-out on [0, 1]: zero slope at both ends, so morphs start and stop gently. */
export function smoothstep(t: number): number {
	const x = Math.min(1, Math.max(0, t));
	return x * x * (3 - 2 * x);
}

export interface Schedule {
	/** Matrices visited in order; the cycle wraps back to the first. */
	readonly regimes: readonly Mat2[];
	/** Seconds spent holding each regime still. */
	readonly holdSeconds: number;
	/** Seconds spent morphing into the next regime. */
	readonly morphSeconds: number;
}

/**
 * The matrix at simulation time `t`: hold regime i, then smoothly
 * interpolate i → i+1, repeating forever.
 */
export function matrixAt(t: number, { regimes, holdSeconds, morphSeconds }: Schedule): Mat2 {
	if (regimes.length === 0) throw new Error('matrixAt: schedule needs at least one regime');

	const segment = holdSeconds + morphSeconds;
	const period = segment * regimes.length;
	// ((t % p) + p) % p keeps the phase in [0, p) even for negative t.
	const phase = ((t % period) + period) % period;
	const index = Math.floor(phase / segment);
	const local = phase - index * segment;

	const from = regimes[index]!;
	const to = regimes[(index + 1) % regimes.length]!;
	if (local < holdSeconds) return from;
	return lerpMat(from, to, smoothstep((local - holdSeconds) / morphSeconds));
}

/** Two decimals, typographic minus sign, and no "−0.00". */
export function formatNumber(value: number): string {
	const rounded = Math.abs(value) < 0.005 ? 0 : value;
	return rounded.toFixed(2).replace('-', '−');
}

/** Human-readable eigenvalues, e.g. "λ = −0.25 ± 1.10i" or "λ₁ = 0.76, λ₂ = −0.76". */
export function formatEigenvalues(eig: Eigenvalues): string {
	if (eig.kind === 'complex') {
		return `λ = ${formatNumber(eig.re)} ± ${formatNumber(eig.im)}i`;
	}
	return `λ₁ = ${formatNumber(eig.l1)}, λ₂ = ${formatNumber(eig.l2)}`;
}
