import React from 'react';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import Logo from '@/components/Logo';
import ScrollHero, { ACCENT } from '@/components/landing/ScrollHero';
import FeaturePan from '@/components/landing/FeaturePan';
import Steps from '@/components/landing/Steps';
import AuthLink from '@/components/landing/AuthLink';

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-night text-chalk">
      <ScrollHero />

      <FeaturePan />

      {/* Founder's note */}
      <section className="border-t border-white/[0.08]">
        <div className="container-wrapper py-24 lg:py-36">
          <blockquote className="type-display max-w-[64rem] text-[32px] leading-[1.05] text-chalk sm:text-[48px] lg:text-[60px]">
            <span className="text-signal">“</span>I struggled with inconsistent workouts and confusing nutrition advice
            myself, so I wanted something that makes training personal and less intimidating.<span className="text-signal">”</span>
          </blockquote>
          <div className="mt-10 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/profilepic.jpeg"
              alt="Abdullah Jamil, founder"
              className="h-12 w-12 rounded-full object-cover grayscale"
            />
            <div>
              <p className="text-sm text-chalk">Abdullah Jamil</p>
              <p className="text-sm text-gray-400">Founder</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-white/[0.08]">
        <div className="container-wrapper py-24 lg:py-36">
          <p className="font-mono text-sm text-gray-400">How it works</p>
          <Steps />
        </div>
      </section>

      {/* CTA: back on the gym floor */}
      <section className="relative isolate overflow-hidden">
        <Image
          src="/gym-floor.webp"
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover object-[30%_70%]"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(20,20,21,0.95)_0%,rgba(20,20,21,0.75)_45%,rgba(20,20,21,0.55)_100%)]"
          aria-hidden="true"
        />
        <div className="container-wrapper flex min-h-[80svh] flex-col justify-end py-20 lg:py-28">
          <h2 className="type-display text-[56px] leading-[0.9] text-chalk sm:text-[96px] lg:text-[140px]">
            Bring your
            <br />
            next set.
          </h2>
          <div className="mt-10 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-base leading-[1.6] text-gray-200 sm:text-lg">
              Make a profile and get your first training week.
            </p>
            <AuthLink
              className="btn-primary h-14 px-7 text-base"
              guest={{ href: '/signup', children: <>Create your profile <ArrowRight className="h-4 w-4" strokeWidth={1.5} /></> }}
              member={{ href: '/dashboard', children: <>Open your dashboard <ArrowRight className="h-4 w-4" strokeWidth={1.5} /></> }}
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08]">
        <div className="container-wrapper flex flex-col items-start justify-between gap-4 py-10 sm:flex-row sm:items-center">
          <Logo accent={ACCENT} />
          <p className="text-sm text-gray-400">© 2026 GymMind.ai</p>
        </div>
      </footer>
    </main>
  );
}
