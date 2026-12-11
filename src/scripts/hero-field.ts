/**
 * Homepage hero: particles following the linear dynamical system dx/dt = A·x,
 * where A slowly morphs between matrices with different eigenvalue structure
 * (spiral → center → saddle → node → …). The math lives in src/lib/linalg.ts;
 * this file owns the canvas, the particle simulation, and the animation loop.
 *
 * Note on mutation: particles and segment buffers are mutated in place. That's
 * a deliberate exception to the immutability rule; this loop runs ~1,500
 * updates × 60 fps, and allocating new objects per particle per frame would
 * churn the garbage collector and cause visible stutter.
 */

import {
	apply,
	classify,
	eigenvalues,
	formatEigenvalues,
	type Mat2,
	matrixAt,
	REGIME_LABELS,
	type Schedule,
} from '../lib/linalg';

/* ==========================================================================
   Tunables
   ========================================================================== */

/**
 * The tour through the trace–determinant plane. Eigenvalues are chosen with
 * similar magnitudes (~0.3–1.1) so every regime moves at a comparable pace.
 */
export const FIELD_SCHEDULE: Schedule = {
	regimes: [
		[-0.25, -1.1, 1.1, -0.25], // stable spiral   λ = −0.25 ± 1.10i
		[0, -0.9, 0.9, 0], //          center          λ = ±0.90i
		[0.7, 0.3, 0.3, -0.7], //      saddle          λ ≈ ±0.76
		[-0.9, 0.25, 0.1, -0.35], //   stable node     λ ≈ −0.31, −0.94
	],
	holdSeconds: 6,
	morphSeconds: 4,
};

/** One particle per this many CSS pixels² of canvas, up to MAX_PARTICLES. */
const PIXELS_PER_PARTICLE = 700;
const MAX_PARTICLES = 1600;

/** Speed is clamped to this range (world units / s); direction is never changed. */
const MIN_SPEED = 0.12;
const MAX_SPEED = 0.9;

/** Small time-varying wobble added to A·x so the flow looks organic, not rigid. */
const NOISE_STRENGTH = 0.12;

/**
 * Fraction of each pixel's opacity erased per 1/60 s; lower = longer trails.
 * Scaled by frame time in draw() so trails look identical at 60 Hz and 120 Hz.
 */
const TRAIL_FADE_PER_60HZ_FRAME = 0.06;
const REFERENCE_FPS = 60;

/** Each particle lives a random lifetime in this range (s), then respawns elsewhere. */
const LIFE_MIN_SECONDS = 2;
const LIFE_MAX_SECONDS = 7;

/** Particles this close to the origin (world units) respawn, since sinks collect them there. */
const ORIGIN_RESPAWN_RADIUS = 0.04;

/** World units visible across the shorter canvas side. */
const WORLD_SPAN = 2.4;

/** Brightness per speed bucket: slow, medium, fast. One stroke() call per bucket. */
const BUCKET_ALPHA = [0.16, 0.3, 0.5] as const;

/** Caption is text in the DOM; updating it every frame would be wasted layout work. */
const CAPTION_INTERVAL_MS = 200;

/** Frame-time cap so a long pause (tab switch) can't teleport particles. */
const MAX_DT = 1 / 30;

/** Retina screens: 2× is plenty for 1px lines; 3× just costs fill rate. */
const MAX_DEVICE_PIXEL_RATIO = 2;

/** Reduced-motion fallback: a single still phase portrait. */
const STATIC_STREAMLINES = 220;
const STATIC_STEPS = 140;
const STATIC_DT = 0.04;

const FALLBACK_STROKE = '#7dd3fc';

/* ==========================================================================
   Types
   ========================================================================== */

interface Particle {
	x: number;
	y: number;
	age: number;
	life: number;
}

interface Viewport {
	width: number; // CSS px
	height: number; // CSS px
	scale: number; // CSS px per world unit
	xMax: number; // half-width in world units
	yMax: number; // half-height in world units
}

/* ==========================================================================
   Helpers
   ========================================================================== */

const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min);

function spawn(p: Particle, view: Viewport): void {
	p.x = randomBetween(-view.xMax, view.xMax);
	p.y = randomBetween(-view.yMax, view.yMax);
	p.age = 0;
	p.life = randomBetween(LIFE_MIN_SECONDS, LIFE_MAX_SECONDS);
}

function isOutOfPlay(p: Particle, view: Viewport): boolean {
	return (
		Math.abs(p.x) > view.xMax * 1.05 ||
		Math.abs(p.y) > view.yMax * 1.05 ||
		Math.hypot(p.x, p.y) < ORIGIN_RESPAWN_RADIUS ||
		p.age > p.life
	);
}

/**
 * Velocity at (x, y): A·x plus a gentle wobble, then rescaled so its length
 * lies in [MIN_SPEED, MAX_SPEED]. Returns [vx, vy, speedFraction ∈ [0, 1]].
 */
function velocity(A: Mat2, x: number, y: number, time: number): [number, number, number] {
	const [ax, ay] = apply(A, x, y);
	const vx = ax + NOISE_STRENGTH * Math.sin(1.7 * y + 0.3 * time);
	const vy = ay + NOISE_STRENGTH * Math.cos(1.3 * x + 0.2 * time);

	const speed = Math.hypot(vx, vy);
	if (speed === 0) return [0, 0, 0];

	const clamped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));
	const k = clamped / speed; // rescale length, keep direction
	return [vx * k, vy * k, (clamped - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)];
}

/** Writes "stable spiral" and "λ = …" into the caption, touching the DOM only on change. */
function updateCaption(caption: HTMLElement | null, A: Mat2): void {
	if (!caption) return;
	const regimeEl = caption.querySelector('[data-regime]');
	const eigenEl = caption.querySelector('[data-eigen]');

	const regime = REGIME_LABELS[classify(A, 0.02)];
	const eigen = formatEigenvalues(eigenvalues(A));
	if (regimeEl && regimeEl.textContent !== regime) regimeEl.textContent = regime;
	if (eigenEl && eigenEl.textContent !== eigen) eigenEl.textContent = eigen;
}

/** Longest we'll wait for an idle period before starting anyway. */
const IDLE_TIMEOUT_MS = 1500;

/**
 * Runs `callback` after the window `load` event, during the next idle period.
 * requestIdleCallback isn't in every Safari version, so fall back to a timeout.
 */
function whenIdle(callback: () => void): void {
	const schedule = (): void => {
		if ('requestIdleCallback' in window) {
			window.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT_MS });
		} else {
			setTimeout(callback, 200);
		}
	};
	if (document.readyState === 'complete') schedule();
	else window.addEventListener('load', schedule, { once: true });
}

/* ==========================================================================
   Mount
   ========================================================================== */

/**
 * Starts the field on `canvas`. Returns a cleanup function that stops the
 * loop and disconnects observers.
 */
export function mountHeroField(canvas: HTMLCanvasElement, caption: HTMLElement | null): () => void {
	const ctx = canvas.getContext('2d');
	if (!ctx) return () => {};

	const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	// Read the accent from CSS so the canvas stays in sync with the design tokens.
	const stroke = getComputedStyle(canvas).getPropertyValue('--color-accent').trim() || FALLBACK_STROKE;

	const view: Viewport = { width: 0, height: 0, scale: 1, xMax: 1, yMax: 1 };
	const particles: Particle[] = [];
	// Per-frame segment buffer: [x0, y0, x1, y1] in CSS px, plus a speed bucket per particle.
	let segments = new Float32Array(0);
	let buckets = new Uint8Array(0);

	let simTime = 0;
	let lastFrame = 0;
	let lastCaption = 0;
	let rafId = 0;
	let running = false;

	const toScreenX = (x: number): number => view.width / 2 + x * view.scale;
	// Flip y so +y is up, matching math convention (rotations go counter-clockwise).
	const toScreenY = (y: number): number => view.height / 2 - y * view.scale;

	function applyContextStyles(): void {
		ctx!.strokeStyle = stroke;
		ctx!.lineWidth = 1;
		ctx!.lineCap = 'round';
	}

	function resize(): void {
		const { width, height } = canvas.getBoundingClientRect();
		if (width === view.width && height === view.height) return;

		const dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
		// Backing store in device pixels; drawing coordinates stay in CSS pixels.
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
		applyContextStyles(); // resizing a canvas resets all context state

		view.width = width;
		view.height = height;
		view.scale = Math.min(width, height) / WORLD_SPAN;
		view.xMax = width / 2 / view.scale;
		view.yMax = height / 2 / view.scale;

		// Grow or shrink the particle pool to match the new area.
		const target = Math.min(MAX_PARTICLES, Math.round((width * height) / PIXELS_PER_PARTICLE));
		while (particles.length < target) {
			const p: Particle = { x: 0, y: 0, age: 0, life: 1 };
			spawn(p, view);
			p.age = Math.random() * p.life; // stagger lifetimes so respawns don't sync up
			particles.push(p);
		}
		particles.length = target;
		segments = new Float32Array(target * 4);
		buckets = new Uint8Array(target);

		if (prefersReducedMotion) drawStatic();
	}

	/** Advance every particle by dt and record the segment it travelled. */
	function step(dt: number): void {
		const A = matrixAt(simTime, FIELD_SCHEDULE);

		for (let i = 0; i < particles.length; i++) {
			const p = particles[i]!;
			const [vx, vy, fraction] = velocity(A, p.x, p.y, simTime);
			const nx = p.x + vx * dt;
			const ny = p.y + vy * dt;

			segments[i * 4] = toScreenX(p.x);
			segments[i * 4 + 1] = toScreenY(p.y);
			segments[i * 4 + 2] = toScreenX(nx);
			segments[i * 4 + 3] = toScreenY(ny);
			buckets[i] = Math.min(BUCKET_ALPHA.length - 1, Math.floor(fraction * BUCKET_ALPHA.length));

			p.x = nx;
			p.y = ny;
			p.age += dt;
			if (isOutOfPlay(p, view)) spawn(p, view);
		}
	}

	function draw(dt: number): void {
		// Fade what's already there toward transparent, which leaves trails behind.
		// Keeping (1 − f) per 1/60 s means keeping (1 − f)^(dt·60) over dt seconds.
		const fade = 1 - Math.pow(1 - TRAIL_FADE_PER_60HZ_FRAME, dt * REFERENCE_FPS);
		ctx!.globalCompositeOperation = 'destination-out';
		ctx!.globalAlpha = 1;
		ctx!.fillStyle = `rgba(0, 0, 0, ${fade})`;
		ctx!.fillRect(0, 0, view.width, view.height);
		ctx!.globalCompositeOperation = 'source-over';

		// One path + stroke per brightness bucket instead of one per particle.
		for (let b = 0; b < BUCKET_ALPHA.length; b++) {
			ctx!.globalAlpha = BUCKET_ALPHA[b]!;
			ctx!.beginPath();
			for (let i = 0; i < particles.length; i++) {
				if (buckets[i] !== b) continue;
				ctx!.moveTo(segments[i * 4]!, segments[i * 4 + 1]!);
				ctx!.lineTo(segments[i * 4 + 2]!, segments[i * 4 + 3]!);
			}
			ctx!.stroke();
		}
	}

	/** Reduced motion: integrate a few hundred streamlines once and leave them still. */
	function drawStatic(): void {
		const A = FIELD_SCHEDULE.regimes[0]!;
		ctx!.clearRect(0, 0, view.width, view.height);
		ctx!.globalAlpha = 0.3;
		ctx!.beginPath();

		const p: Particle = { x: 0, y: 0, age: 0, life: Infinity };
		for (let line = 0; line < STATIC_STREAMLINES; line++) {
			spawn(p, view);
			p.life = Infinity;
			ctx!.moveTo(toScreenX(p.x), toScreenY(p.y));
			for (let s = 0; s < STATIC_STEPS && !isOutOfPlay(p, view); s++) {
				const [vx, vy] = velocity(A, p.x, p.y, 0);
				p.x += vx * STATIC_DT;
				p.y += vy * STATIC_DT;
				ctx!.lineTo(toScreenX(p.x), toScreenY(p.y));
			}
		}
		ctx!.stroke();
		updateCaption(caption, A);
	}

	function frame(now: number): void {
		const dt = Math.min((now - lastFrame) / 1000, MAX_DT);
		lastFrame = now;
		simTime += dt;

		step(dt);
		draw(dt);

		if (now - lastCaption > CAPTION_INTERVAL_MS) {
			updateCaption(caption, matrixAt(simTime, FIELD_SCHEDULE));
			lastCaption = now;
		}
		rafId = requestAnimationFrame(frame);
	}

	function start(): void {
		if (running) return;
		running = true;
		lastFrame = performance.now(); // simTime only advances while visible
		rafId = requestAnimationFrame(frame);
	}

	function stop(): void {
		running = false;
		cancelAnimationFrame(rafId);
	}

	resize();
	const resizeObserver = new ResizeObserver(resize);
	resizeObserver.observe(canvas);

	if (prefersReducedMotion) {
		canvas.dataset.ready = 'true';
		return () => resizeObserver.disconnect();
	}

	// Only animate while the hero is on screen; scrolling past it costs nothing.
	const visibilityObserver = new IntersectionObserver(([entry]) => {
		if (entry?.isIntersecting) start();
		else stop();
	});

	// Don't compete with first render: begin once the page has loaded and the main
	// thread is idle. data-ready lets CSS fade the canvas in (compositor-only).
	let cancelled = false;
	whenIdle(() => {
		if (cancelled) return;
		canvas.dataset.ready = 'true';
		visibilityObserver.observe(canvas);
	});

	return () => {
		cancelled = true;
		stop();
		resizeObserver.disconnect();
		visibilityObserver.disconnect();
	};
}
