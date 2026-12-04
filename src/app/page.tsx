import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Logo from '@/components/Logo';
import ScrollHero from '@/components/landing/ScrollHero';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gray-900 text-gray-100">
      <ScrollHero />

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
