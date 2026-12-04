'use client';

import CountUp from '@/components/ui/CountUp';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  Loader2,
  TrendingUp,
  TrendingDown,
  Dumbbell,
  Scale,
  Trophy,
  Calendar,
  Plus,
} from 'lucide-react';

interface ProgressStats {
  totalWorkouts: number;
  totalDuration: number;
  totalCalories: number;
  currentStreak: number;
  weightChange: number | null;
  currentWeight: number | null;
}

interface WeeklySummary {
  week: string;
  count: number;
}

interface ProgressEntry {
  id: string;
  type: 'workout' | 'weight' | 'achievement';
  date: string;
  data: any;
}

export default function ProgressPage() {
  const { data: session, status } = useSession();
  const [stats, setStats] = useState<ProgressStats | null>(null);
  const [weeklySummary, setWeeklySummary] = useState<WeeklySummary[]>([]);
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [range, setRange] = useState('30');

  useEffect(() => {
    if (status === 'authenticated') {
      fetchProgress();
    }
  }, [status, range]);

  const fetchProgress = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/progress?range=${range}`);
      const data = await response.json();
      
      if (data.success) {
        setStats(data.stats);
        setWeeklySummary(data.weeklySummary || []);
        setEntries(data.entries || []);
      }
    } catch (err) {
      console.error('Error fetching progress:', err);
    } finally {
      setLoading(false);
    }
  };

  const logWeight = async () => {
    if (!newWeight || submitting) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'weight',
          data: {
            weight: parseFloat(newWeight),
            unit: 'lbs',
          },
        }),
      });

      const data = await response.json();
      if (data.success) {
        setShowWeightModal(false);
        setNewWeight('');
        fetchProgress();
      }
    } catch (err) {
      console.error('Error logging weight:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const getMaxWorkouts = () => {
    if (weeklySummary.length === 0) return 7;
    return Math.max(...weeklySummary.map(w => w.count), 7);
  };

  if (status === 'loading' || loading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-[1440px] items-center justify-center px-6 py-8 lg:px-8">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Loading progress
        </div>
      </main>
    );
  }

  const weightEntries = entries.filter(e => e.type === 'weight');
  const achievementEntries = entries.filter(e => e.type === 'achievement');
  const workoutEntries = entries.filter(e => e.type === 'workout');
  const maxWorkouts = getMaxWorkouts();
  const weeklyTotal = weeklySummary.reduce((sum, w) => sum + w.count, 0);

  const statCards = [
    { label: 'Workouts', count: stats?.totalWorkouts || 0, note: `last ${range} days`, accent: true },
    { label: 'Current streak', count: stats?.currentStreak || 0, note: 'days in a row' },
    { label: 'Time trained', text: formatDuration(stats?.totalDuration || 0), note: `last ${range} days` },
    { label: 'Calories burned', count: stats?.totalCalories || 0, note: 'estimated, kcal' },
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Page header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Progress</h1>
          <p className="mt-1 text-sm text-gray-300">Sessions, time under the bar and bodyweight over time</p>
        </div>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="input-base h-9 w-auto pr-8"
          aria-label="Range"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <div key={s.label} className="card-base rise p-5" style={{ ['--i' as string]: i + 1 }}>
            <p className="text-sm text-gray-300">{s.label}</p>
            <p
              className={`type-display mt-3 font-mono text-[44px] leading-none tabular-nums sm:text-[52px] ${
                s.accent ? 'text-primary-500' : 'text-gray-100'
              }`}
            >
              {s.count !== undefined ? <CountUp value={s.count} /> : s.text}
            </p>
            <p className="text-meta mt-2">{s.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Weekly workouts: main chart */}
        <section className="card-base lg:col-span-2">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="text-base font-medium text-gray-100">Workouts per week</h2>
            <span className="text-meta">last 8 weeks · {weeklyTotal} total</span>
          </div>

          {weeklySummary.length > 0 ? (
            <div className="relative h-72">
              {/* Grid lines */}
              <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="border-t border-white/[0.08]" />
                ))}
              </div>
              <div className="absolute inset-0 flex items-end gap-3">
                {weeklySummary.map((week, idx) => {
                  const isCurrent = idx === weeklySummary.length - 1;
                  return (
                    <div key={idx} className="flex h-full flex-1 flex-col items-center justify-end">
                      <div className="flex w-full flex-1 flex-col items-center justify-end pb-2">
                        {week.count > 0 && (
                          <span
                            className={`mb-1.5 font-mono text-xs tabular-nums ${
                              isCurrent ? 'text-gray-100' : 'text-gray-400'
                            }`}
                          >
                            {week.count}
                          </span>
                        )}
                        <div
                          className={`grow-y w-full max-w-12 rounded-t-md transition-[height] duration-500 ease-out ${
                            isCurrent ? 'bg-primary-500' : 'bg-gray-600'
                          }`}
                          style={{ height: `${(week.count / maxWorkouts) * 100}%`, ['--i' as string]: weeklySummary.indexOf(week) }}
                        />
                      </div>
                      <span
                        className={`h-4 font-mono text-xs leading-4 tabular-nums ${
                          isCurrent ? 'text-gray-100' : 'text-gray-400'
                        }`}
                      >
                        {week.week}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center">
              <Calendar className="mx-auto mb-3 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
              <p className="text-sm text-gray-100">No workout data yet</p>
              <p className="mt-1 text-sm text-gray-400">Finished workouts show up here by week</p>
            </div>
          )}
        </section>

        {/* Bodyweight */}
        <section className="card-base">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-medium text-gray-100">Bodyweight</h2>
            <button
              onClick={() => setShowWeightModal(true)}
              className="btn-ghost h-8 w-8 px-0"
              aria-label="Log weight"
              title="Log weight"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          {stats?.currentWeight ? (
            <div className="pb-2">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-[32px] font-medium leading-none tabular-nums text-gray-100">
                  {stats.currentWeight}
                </span>
                <span className="font-mono text-sm text-gray-400">lbs</span>
              </div>

              {stats.weightChange !== null && (
                <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-300">
                  {stats.weightChange < 0 ? (
                    <TrendingDown className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                  ) : stats.weightChange > 0 ? (
                    <TrendingUp className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                  ) : null}
                  <span className="font-mono tabular-nums text-gray-100">
                    {stats.weightChange > 0 ? '+' : ''}{stats.weightChange} lbs
                  </span>
                  <span className="text-gray-400">vs first entry in range</span>
                </p>
              )}
            </div>
          ) : (
            <div className="py-8 text-center">
              <Scale className="mx-auto mb-3 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
              <p className="text-sm text-gray-100">No weight logged</p>
              <button onClick={() => setShowWeightModal(true)} className="btn-secondary mt-4 h-9 px-4">
                Log weight
              </button>
            </div>
          )}

          {/* Recent weight entries */}
          {weightEntries.length > 0 && (
            <ul className="mt-4 divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {weightEntries.slice(0, 5).map((entry, idx) => (
                <li key={idx} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-mono tabular-nums text-gray-400">
                    {new Date(entry.date).toLocaleDateString()}
                  </span>
                  <span className="font-mono tabular-nums text-gray-100">{entry.data.weight} lbs</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Achievements + recent workouts */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="card-base">
          <h2 className="mb-4 text-base font-medium text-gray-100">Achievements</h2>

          {achievementEntries.length > 0 ? (
            <ul className="divide-y divide-white/[0.08]">
              {achievementEntries.map((achievement, idx) => (
                <li key={idx} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" strokeWidth={1.5} />
                  <div className="min-w-0">
                    <p className="text-sm text-gray-100">{achievement.data.achievementName}</p>
                    <p className="mt-0.5 text-sm text-gray-400">{achievement.data.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-8 text-center">
              <Trophy className="mx-auto mb-3 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
              <p className="text-sm text-gray-100">No achievements yet</p>
              <p className="mt-1 text-sm text-gray-400">They are earned by finishing workouts</p>
            </div>
          )}
        </section>
        <section className="card-base lg:col-span-2">
          <h2 className="mb-4 text-base font-medium text-gray-100">Recent workouts</h2>

          {workoutEntries.length > 0 ? (
            <ul className="divide-y divide-white/[0.08]">
              {workoutEntries.slice(0, 10).map((entry, idx) => (
                <li key={idx} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Dumbbell className="h-4 w-4 shrink-0 text-gray-400" strokeWidth={1.5} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-gray-100">{entry.data.workoutName || 'Workout'}</p>
                    <p className="text-meta mt-0.5">
                      {entry.data.duration} min · {entry.data.setsCompleted || 0} sets · {entry.data.caloriesBurned || 0} kcal
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-gray-400">
                    {new Date(entry.date).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-8 text-center">
              <Dumbbell className="mx-auto mb-3 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
              <p className="text-sm text-gray-100">No workouts logged yet</p>
              <Link href="/workout-session" className="btn-primary mt-4 h-9 px-4">
                Start a workout
              </Link>
            </div>
          )}
        </section>

      </div>

      {/* Weight modal */}
      {showWeightModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-gray-800 p-6 animate-scale-in">
            <h3 className="mb-4 text-base font-medium text-gray-100">Log weight</h3>
            <label htmlFor="weight-input" className="label-base">
              Weight (lbs)
            </label>
            <input
              id="weight-input"
              type="number"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder="182.4"
              className="input-base mb-4 font-mono tabular-nums"
              step="0.1"
              autoFocus
            />
            <div className="flex gap-3">
              <button
                onClick={logWeight}
                disabled={!newWeight || submitting}
                className="btn-primary flex-1"
              >
                {submitting ? 'Saving' : 'Save'}
              </button>
              <button
                onClick={() => {
                  setShowWeightModal(false);
                  setNewWeight('');
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
