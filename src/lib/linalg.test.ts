import { describe, expect, test } from 'vitest';
import {
	apply,
	classify,
	determinant,
	eigenvalues,
	formatEigenvalues,
	formatNumber,
	lerpMat,
	type Mat2,
	matrixAt,
	smoothstep,
	trace,
} from './linalg';

// Hand-picked matrices whose eigenvalues are easy to check on paper.
const ROTATION: Mat2 = [0, -1, 1, 0]; // λ = ±i
const DIAGONAL_SADDLE: Mat2 = [2, 0, 0, -3]; // λ = 2, −3
const DAMPED_ROTATION: Mat2 = [-0.5, -2, 2, -0.5]; // λ = −0.5 ± 2i
const IDENTITY: Mat2 = [1, 0, 0, 1]; // λ = 1, 1 (repeated)

describe('trace and determinant', () => {
	test('computes tr = a + d and det = ad − bc', () => {
		const m: Mat2 = [1, 2, 3, 4];
		expect(trace(m)).toBe(5);
		expect(determinant(m)).toBe(-2);
	});
});

describe('apply', () => {
	test('rotation by 90° maps (1, 0) to (0, 1)', () => {
		expect(apply(ROTATION, 1, 0)).toEqual([0, 1]);
	});
});

describe('lerpMat', () => {
	test('returns endpoints at t = 0 and t = 1 and the midpoint at t = 0.5', () => {
		expect(lerpMat(ROTATION, IDENTITY, 0)).toEqual(ROTATION);
		expect(lerpMat(ROTATION, IDENTITY, 1)).toEqual(IDENTITY);
		expect(lerpMat(ROTATION, IDENTITY, 0.5)).toEqual([0.5, -0.5, 0.5, 0.5]);
	});

	test('does not mutate its inputs', () => {
		const from: Mat2 = [1, 2, 3, 4];
		lerpMat(from, IDENTITY, 0.5);
		expect(from).toEqual([1, 2, 3, 4]);
	});
});

describe('eigenvalues', () => {
	test('returns a complex pair for a pure rotation', () => {
		expect(eigenvalues(ROTATION)).toEqual({ kind: 'complex', re: 0, im: 1 });
	});

	test('returns the diagonal entries for a diagonal matrix, larger first', () => {
		expect(eigenvalues(DIAGONAL_SADDLE)).toEqual({ kind: 'real', l1: 2, l2: -3 });
	});

	test('returns −0.5 ± 2i for a damped rotation', () => {
		const eig = eigenvalues(DAMPED_ROTATION);
		expect(eig.kind).toBe('complex');
		if (eig.kind !== 'complex') return;
		expect(eig.re).toBeCloseTo(-0.5);
		expect(eig.im).toBeCloseTo(2);
	});

	test('eigenvalues sum to the trace and multiply to the determinant', () => {
		const m: Mat2 = [-0.9, 0.25, 0.1, -0.35];
		const eig = eigenvalues(m);
		if (eig.kind !== 'real') throw new Error('expected real eigenvalues');
		expect(eig.l1 + eig.l2).toBeCloseTo(trace(m));
		expect(eig.l1 * eig.l2).toBeCloseTo(determinant(m));
	});
});

describe('classify', () => {
	test.each<[string, Mat2, ReturnType<typeof classify>]>([
		['pure rotation → center', ROTATION, 'center'],
		['damped rotation → stable spiral', DAMPED_ROTATION, 'spiral-sink'],
		['growing rotation → unstable spiral', [0.5, -2, 2, 0.5], 'spiral-source'],
		['opposite-sign eigenvalues → saddle', DIAGONAL_SADDLE, 'saddle'],
		['both eigenvalues negative → stable node', [-1, 0, 0, -3], 'node-sink'],
		['both eigenvalues positive → unstable node', [1, 0, 0, 3], 'node-source'],
		['repeated eigenvalue → degenerate', IDENTITY, 'degenerate'],
		['zero eigenvalue → degenerate', [1, 0, 0, 0], 'degenerate'],
	])('%s', (_name, matrix, expected) => {
		expect(classify(matrix)).toBe(expected);
	});
});

describe('smoothstep', () => {
	test('is 0 at 0, 1/2 at 1/2, 1 at 1, and clamps outside [0, 1]', () => {
		expect(smoothstep(0)).toBe(0);
		expect(smoothstep(0.5)).toBe(0.5);
		expect(smoothstep(1)).toBe(1);
		expect(smoothstep(-2)).toBe(0);
		expect(smoothstep(5)).toBe(1);
	});
});

describe('matrixAt', () => {
	const schedule = { regimes: [ROTATION, IDENTITY], holdSeconds: 2, morphSeconds: 2 };

	test('holds the first regime during its hold window', () => {
		expect(matrixAt(0, schedule)).toEqual(ROTATION);
		expect(matrixAt(1.9, schedule)).toEqual(ROTATION);
	});

	test('is halfway between regimes in the middle of a morph', () => {
		expect(matrixAt(3, schedule)).toEqual(lerpMat(ROTATION, IDENTITY, 0.5));
	});

	test('wraps from the last regime back to the first', () => {
		// Period = 2 regimes × 4 s = 8 s, so t = 8 is the start again.
		expect(matrixAt(8, schedule)).toEqual(ROTATION);
		// t = 7 is the middle of the IDENTITY → ROTATION morph.
		expect(matrixAt(7, schedule)).toEqual(lerpMat(IDENTITY, ROTATION, 0.5));
	});

	test('handles negative time', () => {
		expect(matrixAt(-8, schedule)).toEqual(ROTATION);
	});

	test('throws on an empty schedule', () => {
		expect(() => matrixAt(0, { ...schedule, regimes: [] })).toThrow();
	});
});

describe('formatting', () => {
	test('uses a typographic minus and never prints −0.00', () => {
		expect(formatNumber(-0.25)).toBe('−0.25');
		expect(formatNumber(-0.001)).toBe('0.00');
		expect(formatNumber(1.1)).toBe('1.10');
	});

	test('formats complex and real eigenvalue pairs', () => {
		expect(formatEigenvalues({ kind: 'complex', re: -0.25, im: 1.1 })).toBe('λ = −0.25 ± 1.10i');
		expect(formatEigenvalues({ kind: 'real', l1: 0.76, l2: -0.76 })).toBe('λ₁ = 0.76, λ₂ = −0.76');
	});
});
