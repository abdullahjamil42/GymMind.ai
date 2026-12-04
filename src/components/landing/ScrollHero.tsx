'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Logo from '@/components/Logo';

/**
 * Landing hero as one pinned scroll story. A single progress value p (0 to 1) drives everything:
 *   0.00-0.26  camera pushes in on the lifter, the near plane slides past faster than the far one
 *   0.26-0.50  the form check measures: mid-foot line, bar path, joints, knee angle counting to 69°
 *   0.50-0.72  the knee tag grows into the result card
 *   0.78-0.97  the viewfinder closes on the knee joint, becomes the logo mark and settles where the
 *              next section starts (match cut)
 * Three planes (gym far, lifter middle, bench near), one light from the upper right.
 * With reduced motion the hero is static, shown fully measured.
 */

export const ACCENT = '#c4f04a';

// Pose geometry in SVG units (lifter facing right). Angles in the card are computed from these points.
const J = {
  head: [218, 148],
  shoulder: [190, 190],
  elbow: [164, 226],
  hand: [182, 186],
  hip: [68, 300],
  knee: [188, 318],
  ankle: [130, 424],
  toe: [182, 432],
} as const;
const MID_FOOT_X = 150;
const VB = { x: 20, y: 100, w: 260, h: 360 };
const BBOX = [44, 120, 248, 444]; // extent of the skeleton, plate included

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const seg = (p: number, a: number, b: number) => ease(clamp01((p - a) / (b - a)));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const MARK = 20; // half size of the final mark, matches the 40px mark in the next section
const ARM = 16; // bracket arm length

export default function ScrollHero() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const nearRef = useRef<HTMLDivElement>(null);
  const figRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const cornerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const drawRefs = useRef<(SVGPathElement | SVGLineElement | null)[]>([]);
  const arcRef = useRef<SVGPathElement>(null);
  const jointsRef = useRef<SVGGElement>(null);
  const tagRef = useRef<SVGTextElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const update = () => {
      frame = 0;
      const root = rootRef.current;
      const stage = stageRef.current;
      const scene = sceneRef.current;
      const fig = figRef.current;
      const card = cardRef.current;
      const head = headRef.current;
      if (!root || !stage || !scene || !fig || !card || !head) return;

      root.style.height = reduced.matches ? '100svh' : '';

      const W = stage.clientWidth;
      const H = stage.clientHeight;
      const desktop = W >= 1024;

      let p = 0.74;
      if (!reduced.matches) {
        const r = root.getBoundingClientRect();
        const total = r.height - H;
        p = total > 0 ? clamp01(-r.top / total) : 0;
      }

      const a = seg(p, 0, 0.26);
      const b = seg(p, 0.26, 0.5);
      const arc = seg(p, 0.38, 0.5);
      const c = seg(p, 0.5, 0.72);
      const d1 = seg(p, 0.78, 0.88);
      const d2 = seg(p, 0.88, 0.97);
      const done = p >= 0.999;

      // Figure geometry in stage pixels (offsets ignore the scene transform)
      const fx = fig.offsetLeft;
      const fy = fig.offsetTop;
      const k = fig.offsetHeight / VB.h;
      const toStage = (x: number, y: number) => [fx + (x - VB.x) * k, fy + (y - VB.y) * k];
      const ox = fx + fig.offsetWidth / 2;
      const oy = fy + fig.offsetHeight / 2;

      // Camera push. The near plane moves faster than the far one, which is what sells the depth.
      const s = 1 + (desktop ? 0.2 : 0.14) * a;
      scene.style.transformOrigin = `${ox}px ${oy}px`;
      scene.style.transform = `scale(${s})`;
      if (nearRef.current) {
        nearRef.current.style.transform = `translate(${40 * a}px, ${70 * a}px) scale(${1 + 0.35 * a})`;
        nearRef.current.style.opacity = String(1 - d1);
      }
      const T = ([x, y]: number[]) => [ox + (x - ox) * s, oy + (y - oy) * s];

      // Viewfinder: loose around the lifter, locks on, closes on the knee, settles as the mark
      const b0 = toStage(BBOX[0], BBOX[1]);
      const b1 = toStage(BBOX[2], BBOX[3]);
      const loose = desktop ? 40 : 24;
      const tight = desktop ? 12 : 8;
      const R0 = [b0[0] - loose, b0[1] - loose, b1[0] + loose, b1[1] + loose];
      const t0 = T(b0);
      const t1 = T(b1);
      const Ra = [t0[0] - tight, t0[1] - tight, t1[0] + tight, t1[1] + tight];
      const knee = T(toStage(J.knee[0], J.knee[1]));
      const Rk = [knee[0] - MARK, knee[1] - MARK, knee[0] + MARK, knee[1] + MARK];
      const mc = [W / 2, H - 64];
      const Rm = [mc[0] - MARK, mc[1] - MARK, mc[0] + MARK, mc[1] + MARK];
      const R = R0.map((v, i) => lerp(lerp(lerp(v, Ra[i], a), Rk[i], d1), Rm[i], d2));

      const corners = [
        [R[0], R[1]],
        [R[2] - ARM, R[1]],
        [R[0], R[3] - ARM],
        [R[2] - ARM, R[3] - ARM],
      ];
      cornerRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.transform = `translate(${corners[i][0]}px, ${corners[i][1]}px)`;
        el.style.opacity = done ? '0' : '1';
      });

      if (labelRef.current) {
        labelRef.current.style.transform = `translate(${R[0]}px, ${R[1] - 28}px)`;
        labelRef.current.style.opacity = String(1 - d1);
      }

      if (dotRef.current) {
        const dx = lerp(knee[0], mc[0], d2) - 4;
        const dy = lerp(knee[1], mc[1], d2) - 4;
        dotRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
        dotRef.current.style.opacity = done ? '0' : String(d1);
      }
      if (markRef.current) markRef.current.style.opacity = done ? '1' : '0';

      // Measurements
      drawRefs.current.forEach((el) => {
        if (el) el.style.strokeDashoffset = String(1 - b);
      });
      if (arcRef.current) arcRef.current.style.strokeDashoffset = String(1 - arc);
      if (jointsRef.current) jointsRef.current.style.opacity = String(b);
      if (tagRef.current) {
        tagRef.current.textContent = `${Math.round(69 * arc)}°`;
        tagRef.current.style.opacity = String(arc * (1 - c));
      }

      // The headline steps back as the measuring starts, so the lifter owns the frame
      head.style.transform = `translateY(${-24 * b}px)`;
      head.style.opacity = String(1 - 0.75 * c - 0.25 * d1);

      // Result card grows out of the knee tag
      const cw = card.offsetWidth;
      const ch = card.offsetHeight;
      let cx: number;
      let cy: number;
      if (desktop) {
        cx = Math.min(knee[0] + 40, W - 32 - cw);
        cy = Math.min(Math.max(80, knee[1] - ch * 0.3), H - 32 - ch);
      } else {
        cx = 16;
        cy = 72;
      }
      const sc = lerp(0.2, 1, c);
      card.style.transformOrigin = desktop ? '0% 30%' : '100% 100%';
      card.style.transform = `translate(${cx}px, ${cy}px) scale(${sc})`;
      card.style.opacity = String(c * (1 - d1));
      card.style.visibility = c > 0 && d1 < 1 ? 'visible' : 'hidden';

      // The floor goes dark as the viewfinder closes, leaving the mark on the page color
      if (dimRef.current) dimRef.current.style.opacity = String(d1);

      // Scroll cue: gone once the story starts moving; no story to scroll with reduced motion
      if (cueRef.current) {
        cueRef.current.style.opacity = reduced.matches ? '0' : String(1 - clamp01(p / 0.04));
      }
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    reduced.addEventListener('change', request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      reduced.removeEventListener('change', request);
    };
  }, []);

  const joints = [J.shoulder, J.elbow, J.hand, J.hip, J.knee, J.ankle, J.toe];

  return (
    <>
      <div ref={rootRef} className="relative h-[400svh]">
        <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden bg-night">
          {/* Far plane and middle plane: the gym and the lifter, pushed in as one camera */}
          <div ref={sceneRef} className="absolute inset-0 will-change-transform">
            <Image
              src="/gym-floor.webp"
              alt="An empty gym at night with squat racks, benches and loaded barbells"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[50%_60%]"
            />
            <div
              ref={figRef}
              className="absolute right-[4%] top-[12%] aspect-[260/360] h-[36%] lg:bottom-[11%] lg:left-[54%] lg:right-auto lg:top-auto lg:h-[56%]"
            >
              <svg
                viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
                className="h-full w-full overflow-visible"
                aria-hidden="true"
              >
                {/* Mid-foot reference and the bar path drifting ahead of it */}
                <line
                  ref={(el) => {
                    drawRefs.current[0] = el;
                  }}
                  x1={MID_FOOT_X}
                  y1="104"
                  x2={MID_FOOT_X}
                  y2="440"
                  pathLength={1}
                  stroke="#ededed"
                  strokeOpacity="0.45"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                />
                <path
                  ref={(el) => {
                    drawRefs.current[1] = el;
                  }}
                  d={`M${MID_FOOT_X} 120 C 152 140, 176 160, 186 186`}
                  pathLength={1}
                  stroke={ACCENT}
                  strokeWidth="2"
                  fill="none"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                />

                {/* Plate on the bar */}
                <circle cx="186" cy="186" r="44" fill="none" stroke="#ededed" strokeOpacity="0.4" strokeWidth="1.5" />

                {/* Skeleton */}
                <g stroke="#ededed" strokeWidth="3" strokeOpacity="0.9" strokeLinecap="round" fill="none">
                  <line x1={J.shoulder[0]} y1={J.shoulder[1]} x2={J.head[0] - 12} y2={J.head[1] + 16} />
                  <line x1={J.shoulder[0]} y1={J.shoulder[1]} x2={J.hip[0]} y2={J.hip[1]} />
                  <line x1={J.shoulder[0]} y1={J.shoulder[1]} x2={J.elbow[0]} y2={J.elbow[1]} />
                  <line x1={J.elbow[0]} y1={J.elbow[1]} x2={J.hand[0]} y2={J.hand[1]} />
                  <line x1={J.hip[0]} y1={J.hip[1]} x2={J.knee[0]} y2={J.knee[1]} />
                  <line x1={J.knee[0]} y1={J.knee[1]} x2={J.ankle[0]} y2={J.ankle[1]} />
                  <line x1={J.ankle[0]} y1={J.ankle[1]} x2={J.toe[0]} y2={J.toe[1]} />
                </g>
                <circle cx={J.head[0]} cy={J.head[1]} r="20" fill="none" stroke="#ededed" strokeWidth="3" strokeOpacity="0.9" />

                {/* Knee angle: thigh to shin */}
                <path
                  ref={arcRef}
                  d="M160.3 313.9 A 28 28 0 0 0 174.2 342.3"
                  pathLength={1}
                  stroke={ACCENT}
                  strokeWidth="2"
                  fill="none"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                />
                <text
                  ref={tagRef}
                  x="198"
                  y="352"
                  fill={ACCENT}
                  fontSize="16"
                  fontFamily="var(--font-mono)"
                  style={{ opacity: 0 }}
                >
                  0°
                </text>

                <g ref={jointsRef} style={{ opacity: 0 }}>
                  {joints.map(([cx, cy]) => (
                    <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" fill={ACCENT} stroke="#0f0f10" strokeWidth="2" />
                  ))}
                </g>
              </svg>
            </div>
          </div>

          {/* Near plane: the end of a bench, out of focus, sliding past the lens */}
          <div
            ref={nearRef}
            className="pointer-events-none absolute -bottom-[6%] -right-[6%] hidden aspect-[11/9] w-[34vw] origin-bottom-right will-change-transform sm:block"
            aria-hidden="true"
          >
            <Image
              src="/gym-near.webp"
              alt=""
              fill
              sizes="34vw"
              className="object-cover [mask-image:radial-gradient(ellipse_at_100%_100%,black_35%,transparent_72%)]"
            />
          </div>

          {/* Light falls from the upper right; the floor and the left side stay dark for the type */}
          <div
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(20,20,21,0.94)_0%,rgba(20,20,21,0.62)_34%,rgba(20,20,21,0.12)_68%,rgba(20,20,21,0.4)_100%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_right,rgba(20,20,21,0.72)_0%,rgba(20,20,21,0)_58%)] lg:block"
            aria-hidden="true"
          />
          <div ref={dimRef} className="pointer-events-none absolute inset-0 bg-night opacity-0" aria-hidden="true" />

          {/* Navigation */}
          <nav className="container-wrapper absolute inset-x-0 top-0 z-30 flex h-16 items-center justify-between">
            <Logo accent={ACCENT} />
            <div className="flex items-center gap-2">
              <Link href="/login" className="btn-ghost">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary h-9 px-4">
                Get started
              </Link>
            </div>
          </nav>

          {/* Headline: huge, bottom left, on the dark floor */}
          <div className="container-wrapper absolute inset-x-0 bottom-0 z-10 pb-28 lg:pb-32">
            <div ref={headRef} className="max-w-[60rem] will-change-transform">
              <div className="animate-slide-up">
                <h1 className="text-[44px] font-medium leading-[1.02] tracking-[-0.02em] sm:text-[64px] sm:tracking-[-0.03em] lg:text-[88px] lg:tracking-[-0.04em]">
                  Train with a plan,
                  <br />
                  not a guess
                </h1>
                <p className="mt-6 max-w-[34rem] text-base leading-[1.6] text-gray-300 sm:text-lg">
                  GymMind builds your weekly plan from your goal and equipment, logs meals from a plain sentence and
                  answers training questions. Form check from your own videos is in beta.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/signup" className="btn-primary h-12 px-6 text-[15px]">
                    Start free <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </Link>
                  <Link href="#features" className="btn-secondary h-12 px-6 text-[15px]">
                    See what it does
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll cue: bottom centre, two chevrons dropping in turn */}
          <div
            ref={cueRef}
            className="pointer-events-none absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 lg:bottom-8"
            aria-hidden="true"
          >
            <span className="font-mono text-xs text-gray-300">Scroll</span>
            <span className="relative block h-8 w-6">
              {[0, 1].map((i) => (
                <svg
                  key={i}
                  viewBox="0 0 16 10"
                  className="absolute left-0 h-3.5 w-6 animate-scroll-cue opacity-0"
                  style={{ top: i * 11, animationDelay: `${i * 0.18}s` }}
                >
                  <path
                    d="M2 2l6 6 6-6"
                    fill="none"
                    stroke={i === 1 ? ACCENT : '#ededed'}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ))}
            </span>
          </div>

          {/* Result card, grown out of the knee tag */}
          <div
            ref={cardRef}
            className="absolute left-0 top-0 z-20 w-[256px] lg:w-[280px]"
            style={{ opacity: 0, visibility: 'hidden' }}
          >
            <ResultCard />
          </div>

          {/* Viewfinder */}
          <div
            ref={labelRef}
            className="pointer-events-none absolute left-0 top-0 z-20 whitespace-nowrap font-mono text-xs text-gray-200"
            aria-hidden="true"
          >
            <span className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-signal" />
            squat_set2.mp4 <span className="text-gray-400">·</span> <span className="tabular-nums">rep 3 / 5</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              ref={(el) => {
                cornerRefs.current[i] = el;
              }}
              className={`pointer-events-none absolute left-0 top-0 z-20 h-4 w-4 border-signal ${CORNER[i]}`}
              style={{ opacity: 0 }}
              aria-hidden="true"
            />
          ))}
          <div
            ref={dotRef}
            className="pointer-events-none absolute left-0 top-0 z-20 h-2 w-2 rounded-full bg-chalk"
            style={{ opacity: 0 }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* The mark the viewfinder became, and the numbers behind the product */}
      <section className="relative bg-night">
        <div
          ref={markRef}
          className="pointer-events-none absolute left-1/2 top-[-84px] h-10 w-10 -translate-x-1/2"
          style={{ opacity: 0 }}
          aria-hidden="true"
        >
          <span className={`absolute left-0 top-0 h-4 w-4 border-signal ${CORNER[0]}`} />
          <span className={`absolute right-0 top-0 h-4 w-4 border-signal ${CORNER[1]}`} />
          <span className={`absolute bottom-0 left-0 h-4 w-4 border-signal ${CORNER[2]}`} />
          <span className={`absolute bottom-0 right-0 h-4 w-4 border-signal ${CORNER[3]}`} />
          <span className="absolute left-4 top-4 h-2 w-2 rounded-full bg-chalk" />
        </div>
        <div className="container-wrapper pb-24 pt-8 lg:pb-32">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            {SPECS.map((s) => (
              <div key={s.label} className="flex flex-col-reverse justify-end border-t border-white/[0.1] pt-6">
                <dt className="mt-3 text-sm text-gray-400">{s.label}</dt>
                <dd className="font-mono text-[40px] font-medium leading-none tabular-nums text-gray-100">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

export const CORNER = [
  'border-l-[1.5px] border-t-[1.5px]',
  'border-r-[1.5px] border-t-[1.5px]',
  'border-b-[1.5px] border-l-[1.5px]',
  'border-b-[1.5px] border-r-[1.5px]',
];

// Counted from the app: features on the landing page and the options in onboarding
const SPECS = [
  { value: '6', label: 'Tools on one profile' },
  { value: '6', label: 'Training goals to choose from' },
  { value: '3', label: 'Experience levels' },
  { value: '1–7', label: 'Training days a week' },
];

function ResultCard() {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-gray-800 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.4)] lg:p-5">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-gray-300">Form score</span>
        <span className="font-mono text-[28px] font-medium leading-none tabular-nums text-primary-500">82</span>
      </div>
      <ul className="mt-4 space-y-2 border-t border-white/[0.1] pt-4 font-mono text-xs tabular-nums">
        <JointRow name="Knee" value="69°" range="60–90°" status="good" />
        <JointRow name="Hip" value="51°" range="45–80°" status="good" />
        <JointRow name="Torso lean" value="48°" range="30–45°" status="warning" />
      </ul>
      <p className="mt-4 hidden text-[13px] leading-5 text-gray-300 lg:block">
        The bar drifts ahead of mid-foot as your chest drops. Brace before you descend.
      </p>
      <p className="mt-4 text-meta">Form check preview, in beta</p>
    </div>
  );
}

function JointRow({
  name,
  value,
  range,
  status,
}: {
  name: string;
  value: string;
  range: string;
  status: 'good' | 'warning';
}) {
  return (
    <li className="flex items-center gap-3">
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${status === 'good' ? 'bg-[#4cc38a]' : 'bg-[#d6a54a]'}`}
        aria-label={status}
      />
      <span className="flex-1 text-gray-300">{name}</span>
      <span className="text-gray-100">{value}</span>
      <span className="w-14 text-right text-gray-500 lg:w-16">{range}</span>
    </li>
  );
}
