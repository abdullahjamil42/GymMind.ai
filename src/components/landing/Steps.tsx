'use client';

import { useEffect, useRef } from 'react';

/** How it works: a line draws down the page as you scroll and each step lights up when it reaches it. */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const STEPS = [
  { title: 'Set up your profile', text: 'Your goal, experience level, schedule and the equipment you have.' },
  { title: 'Get your plan', text: 'A training week fitted to that profile, with every set, rep and rest written out.' },
  { title: 'Train and log', text: 'Follow the plan, log sets and meals, and ask the coach when a lift feels off.' },
];

export default function Steps() {
  const listRef = useRef<HTMLOListElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const update = () => {
      frame = 0;
      const list = listRef.current;
      if (!list) return;
      const H = window.innerHeight;
      const r = list.getBoundingClientRect();
      // The line's tip follows a point 60% down the screen
      const p = reduced.matches ? 1 : clamp01((H * 0.6 - r.top) / r.height);
      if (lineRef.current) lineRef.current.style.transform = `scaleY(${p})`;
      stepRefs.current.forEach((el) => {
        if (!el) return;
        const reached = reduced.matches || el.offsetTop <= p * r.height + 8;
        el.dataset.on = reached ? '1' : '0';
      });
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, []);

  return (
    <div className="relative mt-16">
    <div className="absolute bottom-0 left-[7px] top-2 w-px bg-white/[0.1] sm:left-[11px]" aria-hidden="true">
      <div ref={lineRef} className="h-full w-px origin-top scale-y-0 bg-signal" />
    </div>
    <ol ref={listRef} className="relative space-y-20 pl-10 sm:pl-16 lg:space-y-28">
      {STEPS.map((s, i) => (
        <li
          key={s.title}
          ref={(el) => {
            stepRefs.current[i] = el;
          }}
          data-on="0"
          className="group relative"
        >
          <span
            className="absolute -left-10 top-2 h-[15px] w-[15px] rounded-full border border-white/[0.2] bg-night transition-colors duration-300 ease-out group-data-[on=1]:border-signal group-data-[on=1]:bg-signal sm:-left-16 sm:h-[23px] sm:w-[23px]"
            aria-hidden="true"
          />
          <div className="opacity-40 transition-[opacity,transform] duration-500 ease-out group-data-[on=1]:translate-x-0 group-data-[on=1]:opacity-100 sm:translate-x-3">
            <span className="font-mono text-sm tabular-nums text-gray-400">Step {i + 1}</span>
            <h3 className="type-display mt-3 text-[40px] leading-[0.95] text-chalk sm:text-[64px] lg:text-[80px]">
              {s.title}
            </h3>
            <p className="mt-4 max-w-lg text-base leading-[1.6] text-gray-300 sm:text-lg">{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
    </div>
  );
}
