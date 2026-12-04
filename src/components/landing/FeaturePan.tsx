'use client';

import { useEffect, useRef, useState } from 'react';
import { CORNER } from './ScrollHero';

/**
 * The six tools as one pinned pan. The frame stays still and the tools slide through it, so the
 * scroll keeps reading as one camera moving along a rack instead of slides fading in and out.
 * Each panel shows an example of what the tool produces. With reduced motion the row scrolls sideways
 * by hand instead.
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export default function FeaturePan() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const update = () => {
      frame = 0;
      const root = rootRef.current;
      const stage = stageRef.current;
      const track = trackRef.current;
      const viewport = viewportRef.current;
      if (!root || !stage || !track || !viewport) return;

      setStill(reduced.matches);
      if (reduced.matches) {
        track.style.transform = '';
        panelRefs.current.forEach((el) => {
          if (el) {
            el.style.transform = '';
            el.style.opacity = '';
          }
        });
        return;
      }

      const H = stage.clientHeight;
      const r = root.getBoundingClientRect();
      const total = r.height - H;
      const p = total > 0 ? clamp01(-r.top / total) : 0;

      // Pan so the first panel starts centred and the last ends centred
      const first = panelRefs.current[0];
      const last = panelRefs.current[panelRefs.current.length - 1];
      if (!first || !last) return;
      const vw = viewport.clientWidth;
      const start = first.offsetLeft + first.offsetWidth / 2 - vw / 2;
      const end = last.offsetLeft + last.offsetWidth / 2 - vw / 2;
      // Each panel holds in the frame for the middle of its stretch, then the camera moves on
      const n = panelRefs.current.length - 1;
      const f = p * n;
      const i0 = Math.min(n - 1, Math.floor(f));
      const t = clamp01((f - i0 - 0.3) / 0.4);
      const pos = (i0 + t * t * (3 - 2 * t)) / n;
      const x = start + (end - start) * pos;
      track.style.transform = `translate3d(${-x}px, 0, 0)`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;

      // The panel in the frame is sharp and full size; the ones either side sit back
      let best = 0;
      let bestD = Infinity;
      panelRefs.current.forEach((el, i) => {
        if (!el) return;
        const c = el.offsetLeft + el.offsetWidth / 2 - x - vw / 2;
        const d = Math.min(1, Math.abs(c) / el.offsetWidth);
        el.style.transform = `scale(${1 - 0.08 * d})`;
        el.style.opacity = String(1 - 0.6 * d);
        if (Math.abs(c) < bestD) {
          bestD = Math.abs(c);
          best = i;
        }
      });
      setActive(best);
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

  return (
    <section id="features" ref={rootRef} className={still ? 'relative bg-night' : 'relative h-[520svh] bg-night'}>
      <div
        ref={stageRef}
        className={
          still
            ? 'relative flex flex-col py-24'
            : 'sticky top-0 flex h-[100svh] flex-col overflow-hidden py-10 lg:py-14'
        }
      >
        <div className="container-wrapper flex w-full items-end justify-between gap-6">
          <h2 className="type-display text-[44px] leading-[0.95] text-chalk sm:text-[64px] lg:text-[80px]">
            Six tools.
            <br />
            One profile.
          </h2>
          <p className="hidden pb-2 font-mono text-sm tabular-nums text-gray-300 sm:block">
            <span className="text-signal">{String(active + 1).padStart(2, '0')}</span> / 06
            <span className="ml-3 text-gray-400">{TOOLS[active].name}</span>
          </p>
        </div>

        <div
          ref={viewportRef}
          className={still ? 'relative mt-10 overflow-x-auto' : 'relative mt-8 flex-1 lg:mt-10'}
        >
          {/* The frame that stays still while the tools pass through it */}
          {!still && (
            <div
              className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-[min(88vw,1040px)] -translate-x-1/2"
              aria-hidden="true"
            >
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`absolute h-5 w-5 border-signal ${CORNER[i]} ${i < 2 ? '-top-3' : '-bottom-3'} ${
                    i % 2 ? '-right-3' : '-left-3'
                  }`}
                />
              ))}
            </div>
          )}

          <div ref={trackRef} className={`flex h-full gap-6 will-change-transform ${still ? 'px-6' : ''}`}>
            {TOOLS.map((t, i) => (
              <div
                key={t.name}
                ref={(el) => {
                  panelRefs.current[i] = el;
                }}
                data-active={i === active ? '1' : '0'}
                className="group grid h-full w-[min(88vw,1040px)] shrink-0 gap-6 rounded-3xl border border-white/[0.1] bg-gray-800 p-6 sm:p-8 lg:grid-cols-[1fr_1.15fr] lg:gap-10 lg:p-12"
              >
                <div className="flex flex-col">
                  <span className="font-mono text-sm tabular-nums text-gray-400">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="type-display mt-4 text-[36px] leading-[0.95] text-chalk sm:text-[48px] lg:text-[56px]">
                    {t.name}
                  </h3>
                  <p className="mt-4 max-w-md text-[15px] leading-[1.6] text-gray-300 sm:text-base">{t.text}</p>
                  {t.beta && <p className="mt-4 font-mono text-xs text-signal">In beta</p>}
                </div>
                <div className="min-h-0">{t.demo}</div>
              </div>
            ))}
          </div>
        </div>

        {!still && (
          <div className="container-wrapper mt-6 w-full">
            <div className="h-px w-full bg-white/[0.1]">
              <div ref={barRef} className="h-px w-full origin-left scale-x-0 bg-signal" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------
// What each tool produces. Examples, labelled as such.
// ------------------------------------------------------------------

const reveal =
  'opacity-0 translate-y-2 transition-[opacity,transform] duration-500 ease-out group-data-[active=1]:translate-y-0 group-data-[active=1]:opacity-100';

function Example({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs text-gray-400">{children}</p>;
}

function PlanDemo() {
  const days = [
    { d: 'Mon', s: 'Lower A' },
    { d: 'Tue', s: 'Upper A' },
    { d: 'Wed', s: '' },
    { d: 'Thu', s: 'Lower B' },
    { d: 'Fri', s: 'Upper B' },
    { d: 'Sat', s: '' },
    { d: 'Sun', s: '' },
  ];
  const lifts = [
    ['Back squat', '4 × 6', '120 s'],
    ['Romanian deadlift', '3 × 8', '90 s'],
    ['Walking lunge', '3 × 10', '60 s'],
    ['Leg curl', '3 × 12', '60 s'],
  ];
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <Example>Example week · 4 days · muscle gain</Example>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((x, i) => (
          <div
            key={x.d}
            className={`${reveal} rounded-lg border px-1.5 py-3 text-center ${
              i === 0 ? 'border-signal/60 bg-signal/10' : 'border-white/[0.08]'
            }`}
            style={{ transitionDelay: `${i * 40}ms` }}
          >
            <p className="font-mono text-[11px] text-gray-400">{x.d}</p>
            <p className={`mt-2 text-[11px] leading-tight sm:text-xs ${x.s ? 'text-chalk' : 'text-gray-500'}`}>
              {x.s || 'Rest'}
            </p>
          </div>
        ))}
      </div>
      <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08] font-mono text-xs tabular-nums sm:text-sm">
        {lifts.map(([n, sets, rest], i) => (
          <li
            key={n}
            className={`${reveal} flex items-center justify-between py-2.5`}
            style={{ transitionDelay: `${300 + i * 60}ms` }}
          >
            <span className="text-gray-200">{n}</span>
            <span className="flex gap-4">
              <span className="text-chalk">{sets}</span>
              <span className="w-12 whitespace-nowrap text-right text-gray-500">{rest}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FormDemo() {
  const rows = [
    ['Knee', '69°', '60–90°', true],
    ['Hip', '51°', '45–80°', true],
    ['Torso lean', '48°', '30–45°', false],
  ] as const;
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <Example>Example check · back squat, side view</Example>
      <div className="flex items-end gap-6">
        <p className={`${reveal} type-display text-[96px] leading-none text-signal sm:text-[128px]`}>82</p>
        <p className={`${reveal} pb-3 text-sm text-gray-300`} style={{ transitionDelay: '120ms' }}>
          Form score
        </p>
      </div>
      <ul className="space-y-2.5 border-t border-white/[0.08] pt-4 font-mono text-xs tabular-nums sm:text-sm">
        {rows.map(([n, v, r, ok], i) => (
          <li key={n} className={`${reveal} flex items-center gap-3`} style={{ transitionDelay: `${200 + i * 70}ms` }}>
            <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-[#4cc38a]' : 'bg-[#d6a54a]'}`} />
            <span className="flex-1 text-gray-300">{n}</span>
            <span className="text-chalk">{v}</span>
            <span className="w-16 text-right text-gray-500">{r}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NutritionDemo() {
  const macros = [
    ['kcal', '328'],
    ['Protein', '17 g'],
    ['Carbs', '42 g'],
    ['Fat', '11 g'],
  ];
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <Example>Example entry</Example>
      <p className={`${reveal} rounded-2xl border border-white/[0.1] bg-night px-5 py-4 text-lg text-chalk sm:text-xl`}>
        Two eggs, a slice of toast and a banana
        <span className="ml-1 inline-block h-5 w-px translate-y-1 bg-signal" />
      </p>
      <dl className="grid grid-cols-4 gap-3">
        {macros.map(([k, v], i) => (
          <div key={k} className={`${reveal} border-t border-white/[0.1] pt-3`} style={{ transitionDelay: `${250 + i * 70}ms` }}>
            <dt className="font-mono text-[11px] text-gray-400">{k}</dt>
            <dd className="type-display mt-1 text-[28px] leading-none text-chalk sm:text-[36px]">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ChatDemo() {
  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <Example>Example reply</Example>
      <div className="space-y-3 text-[15px] leading-[1.55]">
        <p className={`${reveal} ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-chalk px-4 py-3 text-night`}>
          My squat has been stuck at 100 kg for three weeks. What now?
        </p>
        <p
          className={`${reveal} max-w-[90%] rounded-2xl rounded-bl-md border border-white/[0.1] bg-night px-4 py-3 text-gray-200`}
          style={{ transitionDelay: '250ms' }}
        >
          Drop to 90 kg for 3 × 5 this week, then add 2.5 kg each session. If it stalls again, add pause squats on
          your second lower day.
        </p>
      </div>
    </div>
  );
}

function ProgressDemo() {
  const weeks = [2, 3, 3, 2, 4, 4, 3, 4];
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <Example>Example · last 8 weeks</Example>
      <div className="flex h-40 items-end gap-2 sm:h-48">
        {weeks.map((w, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end">
            <div
              className={`w-full origin-bottom scale-y-0 rounded-t-md transition-transform duration-700 ease-out group-data-[active=1]:scale-y-100 ${
                i === weeks.length - 1 ? 'bg-signal' : 'bg-white/[0.16]'
              }`}
              style={{ height: `${(w / 4) * 100}%`, transitionDelay: `${i * 50}ms` }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between border-t border-white/[0.08] pt-4 font-mono text-xs tabular-nums sm:text-sm">
        <span className="text-gray-400">Workouts a week</span>
        <span className="text-chalk">25 total</span>
      </div>
    </div>
  );
}

function RoutineDemo() {
  const groups = [
    ['Chest', 14],
    ['Back', 12],
    ['Quads', 12],
    ['Hamstrings', 4],
    ['Shoulders', 10],
  ] as const;
  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <Example>Example split · weekly sets</Example>
      <ul className="space-y-3 font-mono text-xs tabular-nums sm:text-sm">
        {groups.map(([g, n], i) => {
          const low = n < 8;
          return (
            <li key={g} className="grid grid-cols-[96px_1fr_28px] items-center gap-3">
              <span className={low ? 'text-signal' : 'text-gray-300'}>{g}</span>
              <span className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                <span
                  className={`block h-full origin-left scale-x-0 rounded-full transition-transform duration-700 ease-out group-data-[active=1]:scale-x-100 ${
                    low ? 'bg-signal' : 'bg-white/[0.3]'
                  }`}
                  style={{ width: `${(n / 16) * 100}%`, transitionDelay: `${i * 60}ms` }}
                />
              </span>
              <span className="text-right text-chalk">{n}</span>
            </li>
          );
        })}
      </ul>
      <p className={`${reveal} text-sm text-gray-300`} style={{ transitionDelay: '400ms' }}>
        Hamstrings get a third of the sets your quads do. Add a hinge on one lower day.
      </p>
    </div>
  );
}

const TOOLS = [
  {
    name: 'Workout plans',
    text: 'A weekly plan built from your goal, experience and the equipment you have. Every session lists the sets, reps and rest.',
    demo: <PlanDemo />,
  },
  {
    name: 'Form check',
    text: 'Upload a video of a lift and get coaching notes on a frame. Pose detection on your own footage is still being built.',
    beta: true,
    demo: <FormDemo />,
  },
  {
    name: 'Nutrition log',
    text: 'Type what you ate in a sentence and get the calories and macros worked out.',
    demo: <NutritionDemo />,
  },
  {
    name: 'Coach chat',
    text: 'Ask about training, recovery or a missed session, any time of day. It knows your plan and your level.',
    demo: <ChatDemo />,
  },
  {
    name: 'Progress',
    text: 'Workouts per week, streaks, training time and body weight in one place.',
    demo: <ProgressDemo />,
  },
  {
    name: 'Routine analyzer',
    text: 'Enter your current split and see the weekly sets each muscle group gets, and where it is out of balance.',
    demo: <RoutineDemo />,
  },
];
