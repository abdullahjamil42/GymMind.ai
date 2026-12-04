'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw,
  Clock,
  ChevronDown,
  Info,
  Loader2,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { localDateKey, remainingDays, weekKeyOf } from '@/lib/plan-week';

interface Exercise {
  name: string;
  muscleGroup: string;
  equipment: string;
  sets: number;
  reps: string;
  restSeconds: number;
  instructions: string;
}

interface WorkoutDay {
  day: string;
  name: string;
  focus: string[];
  exercises: Exercise[];
  estimatedDuration: number;
}

interface WorkoutPlan {
  id: string;
  weeklyPlan: WorkoutDay[];
  explanation: string;
  createdAt: string;
  goal?: string;
  weekKey?: string;
  profileChanged?: boolean;
}

const DAY_LABELS: Record<string, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export default function WorkoutPlanPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [exerciseExplanation, setExerciseExplanation] = useState<{name: string; text: string} | null>(null);
  const [loadingExplanation, setLoadingExplanation] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [dayCount, setDayCount] = useState<number | null>(null);

  const today = localDateKey();
  const left = remainingDays(today);
  const planIsCurrent = !!workoutPlan && workoutPlan.weekKey === weekKeyOf(today);
  const activePlan = planIsCurrent ? workoutPlan : null;
  const pickedCount = dayCount ?? Math.min(3, left.length);

  // Fetch current workout plan
  useEffect(() => {
    if (status === 'authenticated') {
      fetchWorkoutPlan();
    }
  }, [status]);

  const fetchWorkoutPlan = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/workout-plan/generate');
      const data = await response.json();
      
      if (data.success && data.workoutPlan) {
        setWorkoutPlan(data.workoutPlan);
        // Auto-expand first day
        if (data.workoutPlan.weeklyPlan?.length > 0) {
          setExpandedDay(data.workoutPlan.weeklyPlan[0].day);
        }
      }
    } catch (err) {
      console.error('Error fetching workout plan:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateNewPlan = async () => {
    try {
      setGenerating(true);
      setError('');
      
      const response = await fetch('/api/workout-plan/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: pickedCount, today }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate plan');
      }
      
      setWorkoutPlan(data.workoutPlan);
      setChoosing(false);
      if (data.workoutPlan.weeklyPlan?.length > 0) {
        setExpandedDay(data.workoutPlan.weeklyPlan[0].day);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate workout plan');
    } finally {
      setGenerating(false);
    }
  };

  const explainExercise = async (exerciseName: string) => {
    try {
      setLoadingExplanation(true);
      setExerciseExplanation(null);
      
      const response = await fetch('/api/workout-plan/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseName }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setExerciseExplanation({
          name: exerciseName,
          text: data.explanation,
        });
      }
    } catch (err) {
      console.error('Error explaining exercise:', err);
    } finally {
      setLoadingExplanation(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Loading plan
        </div>
      </main>
    );
  }

  const WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Page header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Plan</h1>
          <p className="mt-2 text-sm text-gray-300">
            {activePlan
              ? `${activePlan.weeklyPlan.length} training ${activePlan.weeklyPlan.length === 1 ? 'day' : 'days'} this week`
              : 'Built from your goal, experience level and the days left this week'}
          </p>
        </div>
        {activePlan && !choosing && (
          <button
            onClick={() => setChoosing(true)}
            disabled={generating}
            className="btn-secondary"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                Generating
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                Regenerate
              </>
            )}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-sm text-[#f08b8e]">
          {error}
        </div>
      )}

      {/* Choose how many days: new plan, new week, changed profile or a manual regenerate */}
      {(!activePlan || choosing) && !generating && (
        <div className="card-base max-w-2xl">
          <h2 className="text-lg font-medium text-gray-100">
            {!workoutPlan ? 'No plan yet' : activePlan ? 'Rebuild this week' : 'A new week has started'}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-300">
            {left.length === 1
              ? 'Only Sunday is left this week, so the plan will be one session.'
              : `The plan runs from today (${DAY_LABELS[left[0]]}) to Sunday. You have ${left.length} days left this week. How many will you train?`}
          </p>

          {left.length > 1 && (
            <div className="mt-5 flex flex-wrap gap-2" role="radiogroup" aria-label="Training days this week">
              {left.map((_, i) => {
                const n = i + 1;
                const on = n === pickedCount;
                return (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setDayCount(n)}
                    className={cn(
                      'h-11 w-11 rounded-[10px] border font-mono text-sm tabular-nums transition-colors duration-150 ease-out',
                      on
                        ? 'border-primary-500/60 bg-gray-700 text-primary-500'
                        : 'border-white/[0.08] bg-gray-800 text-gray-200 hover:border-white/[0.16]'
                    )}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <button onClick={generateNewPlan} disabled={generating} className="btn-primary">
              {workoutPlan ? 'Build plan' : 'Generate plan'}
            </button>
            {choosing && (
              <button onClick={() => setChoosing(false)} className="btn-ghost">
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {/* Profile changed since the plan was made */}
      {activePlan?.profileChanged && !choosing && !generating && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-500/30 bg-primary-500/[0.06] px-4 py-3 text-sm text-gray-200">
          <span>Your profile has changed since this plan was built.</span>
          <button onClick={() => setChoosing(true)} className="btn-secondary h-9">
            Rebuild for this week
          </button>
        </div>
      )}

      {/* Generating */}
      {generating && (
        <div className="card-base flex max-w-2xl items-start gap-4">
          <Loader2 className="mt-0.5 h-[18px] w-[18px] shrink-0 animate-spin text-gray-400" strokeWidth={1.5} />
          <div>
            <h2 className="text-lg font-medium text-gray-100">Building your plan</h2>
            <p className="mt-1 text-sm text-gray-300">
              Working from your goal, experience level and training days
            </p>
          </div>
        </div>
      )}

      {/* Plan */}
      {activePlan && !generating && !choosing && (
        <div className="space-y-6">
          {/* Week overview */}
          <section className="card-base">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-medium text-gray-100">Week</h2>
                <p className="text-meta mt-1">
                  {activePlan.weeklyPlan.length} of 7 days
                </p>
              </div>
              <button
                onClick={() => setShowExplanation(!showExplanation)}
                className="btn-ghost -mr-3 -mt-1"
              >
                <Info className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                {showExplanation ? 'Hide reasoning' : 'Why this plan'}
              </button>
            </div>

            {showExplanation && activePlan.explanation && (
              <div className="surface-raised mb-5 p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">{activePlan.explanation}</p>
              </div>
            )}

            <div className="grid grid-cols-7 gap-2">
              {WEEK.map((day) => {
                const workoutDay = activePlan.weeklyPlan.find(d => d.day === day);
                const selected = expandedDay === day;
                return (
                  <button
                    key={day}
                    onClick={() => workoutDay && setExpandedDay(expandedDay === day ? null : day)}
                    disabled={!workoutDay}
                    className={cn(
                      'relative flex min-h-[72px] flex-col justify-between overflow-hidden rounded-[10px] border p-3 text-left transition-colors duration-150 ease-out',
                      workoutDay
                        ? 'border-white/[0.08] bg-gray-700 hover:bg-gray-600'
                        : 'cursor-default border-white/[0.04] bg-transparent',
                      selected && 'border-primary-500/50 bg-gray-700'
                    )}
                  >
                    {selected && <span className="absolute inset-x-0 top-0 h-0.5 bg-primary-500" aria-hidden />}
                    <span className={cn('font-mono text-xs', workoutDay ? 'text-gray-300' : 'text-gray-500')}>
                      {DAY_LABELS[day].slice(0, 3)}
                    </span>
                    <span
                      className={cn(
                        'mt-2 hidden truncate text-xs md:block',
                        workoutDay ? 'text-gray-100' : 'text-gray-500'
                      )}
                    >
                      {workoutDay ? workoutDay.name : 'Rest'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Days */}
          <div className="space-y-3">
            {activePlan.weeklyPlan.map((day) => {
              const open = expandedDay === day.day;
              return (
                <section
                  key={day.day}
                  className="overflow-hidden rounded-2xl border border-white/[0.08] bg-gray-800"
                >
                  <button
                    onClick={() => setExpandedDay(expandedDay === day.day ? null : day.day)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors duration-150 ease-out hover:bg-gray-700/40"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <span className="w-10 shrink-0 font-mono text-xs text-gray-400">
                        {DAY_LABELS[day.day]?.slice(0, 3)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-medium text-gray-100">{day.name}</h3>
                        <p className="text-sm text-gray-400">{DAY_LABELS[day.day]}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-6">
                      <span className="text-meta hidden sm:inline">
                        {day.exercises.length} exercises
                      </span>
                      <span className="text-meta flex items-center gap-1.5">
                        <Clock className="h-4 w-4" strokeWidth={1.5} />
                        {day.estimatedDuration} min
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 text-gray-400 transition-transform duration-200 ease-out',
                          open && 'rotate-180'
                        )}
                        strokeWidth={1.5}
                      />
                    </div>
                  </button>

                  {open && (
                    <div className="border-t border-white/[0.08] px-6 pb-6">
                      {/* Focus areas */}
                      {day.focus.length > 0 && (
                        <div className="flex flex-wrap gap-2 py-4">
                          {day.focus.map((area) => (
                            <span
                              key={area}
                              className="rounded-md bg-gray-700 px-2 py-1 text-xs capitalize text-gray-300"
                            >
                              {area}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Column labels */}
                      <div className="hidden grid-cols-[32px_1fr_96px_72px_40px] gap-4 border-b border-white/[0.08] pb-2 text-xs text-gray-400 md:grid">
                        <span>#</span>
                        <span>Exercise</span>
                        <span className="text-right">Sets × reps</span>
                        <span className="text-right">Rest</span>
                        <span />
                      </div>

                      {/* Exercises */}
                      <ol className="divide-y divide-white/[0.06]">
                        {day.exercises.map((exercise, idx) => (
                          <li
                            key={idx}
                            className="grid grid-cols-[32px_1fr_40px] items-start gap-4 py-4 md:grid-cols-[32px_1fr_96px_72px_40px]"
                          >
                            <span className="pt-0.5 font-mono text-sm tabular-nums text-gray-500">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <h4 className="text-sm font-medium text-gray-100">{exercise.name}</h4>
                              <p className="mt-1 text-xs capitalize text-gray-400">
                                {exercise.equipment}
                                <span className="font-mono normal-case tabular-nums md:hidden">
                                  {' · '}{exercise.sets} × {exercise.reps} · {exercise.restSeconds}s rest
                                </span>
                              </p>
                              {exercise.instructions && (
                                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-400">{exercise.instructions}</p>
                              )}
                            </div>
                            <span className="hidden pt-0.5 text-right font-mono text-sm tabular-nums text-gray-100 md:block">
                              {exercise.sets} × {exercise.reps}
                            </span>
                            <span className="hidden pt-0.5 text-right font-mono text-sm tabular-nums text-gray-300 md:block">
                              {exercise.restSeconds}s
                            </span>
                            <button
                              onClick={() => explainExercise(exercise.name)}
                              className="btn-ghost -mt-1.5 h-8 w-8 px-0"
                              title="Explain this exercise"
                              aria-label={`Explain ${exercise.name}`}
                            >
                              <Info className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                            </button>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* Exercise explanation */}
      {(exerciseExplanation || loadingExplanation) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[80vh] w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.08] bg-gray-800">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <h3 className="text-base font-medium text-gray-100">
                {loadingExplanation ? 'Loading' : exerciseExplanation?.name}
              </h3>
              <button
                onClick={() => setExerciseExplanation(null)}
                className="btn-ghost -mr-2 h-8 w-8 px-0"
                aria-label="Close"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-6">
              {loadingExplanation ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-[18px] w-[18px] animate-spin text-gray-400" strokeWidth={1.5} />
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">{exerciseExplanation?.text}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
