import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Logo from '@/components/Logo';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gray-900 text-gray-100">
      {/* Navigation */}
      <nav className="container-wrapper flex h-16 items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost">
            Log in
          </Link>
          <Link href="/signup" className="btn-primary h-9 px-4">
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="container-wrapper grid min-h-[calc(100svh-4rem)] items-center gap-12 py-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-16">
        <div className="animate-slide-up">
          <h1 className="text-[40px] font-medium leading-[1.04] tracking-[-0.03em] sm:text-[56px] lg:text-[68px]">
            Train with a plan, not a guess
          </h1>
          <p className="mt-6 max-w-[36rem] text-lg leading-[1.6] text-gray-300">
            GymMind builds your weekly plan from your goal and equipment, logs meals from a plain sentence and answers
            training questions. Form check from your own videos is in beta.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link href="/signup" className="btn-primary h-12 px-6 text-[15px]">
              Start free <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
            <Link href="#features" className="btn-secondary h-12 px-6 text-[15px]">
              See what it does
            </Link>
          </div>
        </div>

        <FormPreview />
      </section>

      {/* Founder's note */}
      <section className="border-t border-white/[0.08]">
        <div className="container-wrapper grid gap-8 py-24 md:grid-cols-[200px_1fr] md:gap-16 lg:py-32">
          <div className="flex items-center gap-4 md:flex-col md:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/profilepic.jpeg"
              alt="Abdullah Jamil, founder"
              className="h-14 w-14 rounded-full object-cover grayscale"
            />
            <div>
              <p className="text-sm text-gray-100">Abdullah Jamil</p>
              <p className="text-sm text-gray-400">Founder</p>
            </div>
          </div>
          <blockquote className="max-w-[44rem] text-xl leading-[1.6] text-gray-200 sm:text-2xl sm:leading-[1.5]">
            I built GymMind.ai for beginners. I struggled with inconsistent workouts and confusing nutrition advice
            myself, so I wanted something that makes training personal and less intimidating, whether it is your first
            week in a gym or you are tuning a routine you have run for years.
          </blockquote>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-white/[0.08] scroll-mt-8">
        <div className="container-wrapper py-24 lg:py-32">
          <div className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16">
            <div>
              <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.02em] sm:text-[40px]">
                What it does
              </h2>
              <p className="mt-4 max-w-sm text-gray-300">Six tools that share one profile, so each one knows your goal, level and equipment.</p>
            </div>
            <dl className="grid gap-x-12 sm:grid-cols-2">
              {FEATURES.map((f, i) => (
                <div key={f.title} className="border-t border-white/[0.08] py-6">
                  <dt className="flex items-baseline gap-3">
                    <span className="text-meta">{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-[17px] font-medium text-gray-100">{f.title}</span>
                  </dt>
                  <dd className="mt-2 pl-8 text-[15px] leading-[1.6] text-gray-300">{f.description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-white/[0.08]">
        <div className="container-wrapper py-24 lg:py-32">
          <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.02em] sm:text-[40px]">How it works</h2>
          <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-6">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-white/[0.08] bg-gray-800 p-6">
                <span className="text-meta">Step {i + 1}</span>
                <h3 className="mt-6 text-[17px] font-medium text-gray-100">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-gray-300">{s.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-white/[0.08]">
        <div className="container-wrapper flex flex-col items-start justify-between gap-8 py-24 md:flex-row md:items-end lg:py-32">
          <div>
            <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.02em] sm:text-[40px]">
              Bring your next set
            </h2>
            <p className="mt-4 max-w-md text-gray-300">Make a profile and get your first training week.</p>
          </div>
          <Link href="/signup" className="btn-primary h-12 px-6 text-[15px]">
            Create your profile <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08]">
        <div className="container-wrapper flex flex-col items-start justify-between gap-4 py-10 sm:flex-row sm:items-center">
          <Logo />
          <p className="text-sm text-gray-400">© 2026 GymMind.ai</p>
        </div>
      </footer>
    </main>
  );
}

const FEATURES = [
  {
    title: 'Workout plans',
    description: 'A weekly plan built from your goal, experience and the equipment you have.',
  },
  {
    title: 'Form check, in beta',
    description: 'Upload a video of a lift and get coaching notes on a frame. Pose detection on your own footage is still being built.',
  },
  {
    title: 'Nutrition log',
    description: 'Type what you ate in a sentence and get the calories and macros worked out.',
  },
  {
    title: 'Coach chat',
    description: 'Ask about training, recovery or a missed session, any time of day.',
  },
  {
    title: 'Progress',
    description: 'Workouts per week, streaks, training time and body weight in one place.',
  },
  {
    title: 'Routine analyzer',
    description: 'Enter your current split and see the weekly sets each muscle group gets, and where it is out of balance.',
  },
];

const STEPS = [
  { title: 'Set up your profile', description: 'Your goal, experience level, schedule and equipment.' },
  { title: 'Get your plan', description: 'A training week fitted to that profile.' },
  { title: 'Train and log', description: 'Follow the plan, log sets and meals, and ask the coach when a lift feels off.' },
];

/** Hero moment: an example form-check result. Pose skeleton, bar path vs mid-foot, joint angles and the result card. */
// Geometry (viewBox 500x600, lifter facing right). Angles in the card are computed from these points.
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

function FormPreview() {
  const joints = [J.shoulder, J.elbow, J.hand, J.hip, J.knee, J.ankle, J.toe];
  return (
    <figure className="relative mx-auto w-full max-w-[560px] animate-fade-in lg:max-w-none">
      <div className="relative aspect-square overflow-hidden rounded-[20px] border border-white/[0.08] bg-gray-950">
        <svg viewBox="0 30 500 500" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {/* Floor */}
          <rect x="0" y="436" width="500" height="164" fill="#141415" />
          <line x1="0" y1="436" x2="500" y2="436" stroke="#ffffff" strokeOpacity="0.1" />
          {/* Height scale on the left edge */}
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={i}
              x1="20"
              x2={i % 2 === 0 ? 34 : 28}
              y1={84 + i * 32}
              y2={84 + i * 32}
              stroke="#ffffff"
              strokeOpacity="0.14"
            />
          ))}

          {/* Mid-foot reference and the bar path drifting ahead of it */}
          <line x1={MID_FOOT_X} y1="72" x2={MID_FOOT_X} y2="436" stroke="#ededed" strokeOpacity="0.3" strokeDasharray="2 6" />
          <path d={`M${MID_FOOT_X} 96 C 152 130, 176 160, 186 186`} stroke="#c4f04a" strokeWidth="1.5" fill="none" />
          <text x={MID_FOOT_X + 8} y="84" fill="#85858b" fontSize="12" fontFamily="var(--font-mono)">
            mid-foot
          </text>

          {/* Plate on the bar, behind the lifter */}
          <circle cx="186" cy="186" r="44" fill="#1c1c1f" stroke="#ffffff" strokeOpacity="0.14" />
          <circle cx="186" cy="186" r="28" fill="none" stroke="#ffffff" strokeOpacity="0.07" />

          {/* Skeleton */}
          <g stroke="#ededed" strokeWidth="3" strokeLinecap="round" fill="none">
            <line x1={J.shoulder[0]} y1={J.shoulder[1]} x2={J.head[0] - 12} y2={J.head[1] + 16} />
            <line x1={J.shoulder[0]} y1={J.shoulder[1]} x2={J.hip[0]} y2={J.hip[1]} />
            <line x1={J.shoulder[0]} y1={J.shoulder[1]} x2={J.elbow[0]} y2={J.elbow[1]} />
            <line x1={J.elbow[0]} y1={J.elbow[1]} x2={J.hand[0]} y2={J.hand[1]} />
            <line x1={J.hip[0]} y1={J.hip[1]} x2={J.knee[0]} y2={J.knee[1]} />
            <line x1={J.knee[0]} y1={J.knee[1]} x2={J.ankle[0]} y2={J.ankle[1]} />
            <line x1={J.ankle[0]} y1={J.ankle[1]} x2={J.toe[0]} y2={J.toe[1]} />
          </g>
          <circle cx={J.head[0]} cy={J.head[1]} r="20" fill="#0f0f10" stroke="#ededed" strokeWidth="3" />

          {/* Knee angle arc: thigh to shin, 69 degrees */}
          <path d="M160.3 313.9 A 28 28 0 0 0 174.2 342.3" stroke="#c4f04a" strokeWidth="1.5" fill="none" />
          <text x="196" y="352" fill="#c4f04a" fontSize="14" fontFamily="var(--font-mono)">
            69°
          </text>

          {joints.map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" fill="#c4f04a" stroke="#0f0f10" strokeWidth="2" />
          ))}
        </svg>

        {/* Viewfinder lock on the subject */}
        <div className="viewfinder absolute left-[8%] top-[16%] h-[67%] w-[44%]" aria-hidden="true" />

        <div className="absolute left-5 right-5 top-5 flex items-center justify-between font-mono text-xs text-gray-400">
          <span>squat_set2.mp4</span>
          <span className="tabular-nums">rep 3 / 5</span>
        </div>

        <ResultCard className="absolute right-4 top-14 hidden w-[280px] sm:block" />
      </div>
      <ResultCard className="mt-3 sm:hidden" />
      <p className="mt-3 text-meta">Form check preview, in beta</p>
    </figure>
  );
}

function ResultCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-white/[0.08] bg-gray-800 p-5 shadow-[0_8px_24px_rgba(0,0,0,0.4)] ${className}`}
    >
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-gray-300">Form score</span>
        <span className="font-mono text-[28px] font-medium leading-none tabular-nums text-primary-500">82</span>
      </div>
      <ul className="mt-4 space-y-2 border-t border-white/[0.08] pt-4 font-mono text-xs tabular-nums">
        <JointRow name="Knee" value="69°" range="60–90°" status="good" />
        <JointRow name="Hip" value="51°" range="45–80°" status="good" />
        <JointRow name="Torso lean" value="48°" range="30–45°" status="warning" />
      </ul>
      <p className="mt-4 text-[13px] leading-5 text-gray-300">
        The bar drifts ahead of mid-foot as your chest drops. Brace before you descend.
      </p>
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
      <span className="w-16 text-right text-gray-500">{range}</span>
    </li>
  );
}
