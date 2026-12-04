'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Play,
  SkipForward,
  Check,
  X,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';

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

interface SetLog {
  setNumber: number;
  reps: number;
  weight?: number;
  completed: boolean;
}

interface ExerciseProgress {
  exerciseIndex: number;
  sets: SetLog[];
  completed: boolean;
}

export default function WorkoutSessionPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [todayWorkout, setTodayWorkout] = useState<WorkoutDay | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentSetIndex, setCurrentSetIndex] = useState(0);
  const [exerciseProgress, setExerciseProgress] = useState<ExerciseProgress[]>([]);
  const [isResting, setIsResting] = useState(false);
  const [restTimeLeft, setRestTimeLeft] = useState(0);
  const [workoutStartTime, setWorkoutStartTime] = useState<Date | null>(null);
  const [workoutComplete, setWorkoutComplete] = useState(false);
  const [totalTime, setTotalTime] = useState(0);
  const [repsInput, setRepsInput] = useState('');
  const [weightInput, setWeightInput] = useState('');

  // Get today's day name
  const getTodayDayName = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  };

  // Fetch today's workout
  useEffect(() => {
    if (status === 'authenticated') {
      fetchTodayWorkout();
    }
  }, [status]);

  const fetchTodayWorkout = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/workout-plan/generate');
      const data = await response.json();
      
      if (data.success && data.workoutPlan?.weeklyPlan) {
        const today = getTodayDayName();
        const todayPlan = data.workoutPlan.weeklyPlan.find(
          (day: WorkoutDay) => day.day.toLowerCase() === today
        );
        
        if (todayPlan && todayPlan.exercises.length > 0) {
          setTodayWorkout(todayPlan);
          // Initialize exercise progress
          const progress: ExerciseProgress[] = todayPlan.exercises.map((_: Exercise, idx: number) => ({
            exerciseIndex: idx,
            sets: [],
            completed: false,
          }));
          setExerciseProgress(progress);
        }
      }
    } catch (err) {
      console.error('Error fetching workout:', err);
    } finally {
      setLoading(false);
    }
  };

  // Start workout timer
  const startWorkout = () => {
    setWorkoutStartTime(new Date());
  };

  // Rest timer countdown
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isResting && restTimeLeft > 0) {
      interval = setInterval(() => {
        setRestTimeLeft(prev => {
          if (prev <= 1) {
            setIsResting(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isResting, restTimeLeft]);

  // Calculate elapsed time
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (workoutStartTime && !workoutComplete) {
      interval = setInterval(() => {
        setTotalTime(Math.floor((new Date().getTime() - workoutStartTime.getTime()) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [workoutStartTime, workoutComplete]);

  // Format time as mm:ss
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Complete current set
  const completeSet = () => {
    if (!todayWorkout) return;

    const currentExercise = todayWorkout.exercises[currentExerciseIndex];
    const reps = parseInt(repsInput) || parseInt(currentExercise.reps) || 10;
    const weight = parseFloat(weightInput) || undefined;

    // Log the set
    const newProgress = [...exerciseProgress];
    newProgress[currentExerciseIndex].sets.push({
      setNumber: currentSetIndex + 1,
      reps,
      weight,
      completed: true,
    });

    // Check if all sets for this exercise are done
    if (currentSetIndex + 1 >= currentExercise.sets) {
      newProgress[currentExerciseIndex].completed = true;
      
      // Move to next exercise or complete workout
      if (currentExerciseIndex + 1 >= todayWorkout.exercises.length) {
        setWorkoutComplete(true);
        setExerciseProgress(newProgress);
        // Log workout to progress
        logWorkoutProgress(newProgress);
        return;
      } else {
        setCurrentExerciseIndex(prev => prev + 1);
        setCurrentSetIndex(0);
      }
    } else {
      // Start rest timer
      setIsResting(true);
      setRestTimeLeft(currentExercise.restSeconds || 60);
      setCurrentSetIndex(prev => prev + 1);
    }

    setExerciseProgress(newProgress);
    setRepsInput('');
    setWeightInput('');
  };

  // Log workout progress to database
  const logWorkoutProgress = async (progress: ExerciseProgress[]) => {
    try {
      const completedSets = progress.reduce((acc, ex) => acc + ex.sets.length, 0);
      const duration = Math.round(totalTime / 60);
      const calories = Math.round((totalTime / 60) * 7);

      await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'workout',
          data: {
            workoutName: todayWorkout?.name || 'Workout',
            duration,
            exercises: todayWorkout?.exercises.length || 0,
            setsCompleted: completedSets,
            caloriesBurned: calories,
          },
        }),
      });
    } catch (err) {
      console.error('Failed to log workout progress:', err);
    }
  };

  // Skip rest
  const skipRest = () => {
    setIsResting(false);
    setRestTimeLeft(0);
  };

  // Skip exercise
  const skipExercise = () => {
    if (!todayWorkout) return;
    
    if (currentExerciseIndex + 1 >= todayWorkout.exercises.length) {
      setWorkoutComplete(true);
    } else {
      setCurrentExerciseIndex(prev => prev + 1);
      setCurrentSetIndex(0);
      setIsResting(false);
    }
  };

  // Calculate calories burned (rough estimate)
  const estimateCaloriesBurned = () => {
    const minutes = totalTime / 60;
    // Average 6-8 calories per minute for strength training
    return Math.round(minutes * 7);
  };

  // Calculate completed sets
  const getCompletedSets = () => {
    return exerciseProgress.reduce((acc, ex) => acc + ex.sets.length, 0);
  };

  const getTotalSets = () => {
    if (!todayWorkout) return 0;
    return todayWorkout.exercises.reduce((acc, ex) => acc + ex.sets, 0);
  };

  const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  if (status === 'loading' || loading) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Loading workout
        </div>
      </main>
    );
  }

  // No workout for today
  if (!todayWorkout) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="mb-8">
          <h1 className="page-title">Workout</h1>
          <p className="mt-2 text-sm text-gray-300">{todayLabel}</p>
        </div>

        <div className="card-base max-w-2xl">
          <h2 className="text-lg font-medium text-gray-100">Nothing scheduled today</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-300">
            Today is a rest day in your plan, or you haven&apos;t generated a plan yet.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/workout-plan" className="btn-primary">
              View plan
            </Link>
            <Link href="/dashboard" className="btn-secondary">
              Back to overview
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Workout complete screen
  if (workoutComplete) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm text-[#4cc38a]">
            <Check className="h-4 w-4" strokeWidth={1.5} />
            Logged
          </div>
          <h1 className="page-title mt-2">Workout complete</h1>
          <p className="mt-2 text-sm text-gray-300">{todayWorkout.name}</p>
        </div>

        <div className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="card-base">
            <p className="text-sm text-gray-400">Duration</p>
            <p className="mt-2 font-mono text-[32px] font-medium leading-none tabular-nums text-primary-500">
              {formatTime(totalTime)}
            </p>
          </div>
          <div className="card-base">
            <p className="text-sm text-gray-400">Sets completed</p>
            <p className="mt-2 font-mono text-[32px] font-medium leading-none tabular-nums text-gray-100">
              {getCompletedSets()}
              <span className="text-base text-gray-500"> / {getTotalSets()}</span>
            </p>
          </div>
          <div className="card-base">
            <p className="text-sm text-gray-400">Calories, estimated</p>
            <p className="mt-2 font-mono text-[32px] font-medium leading-none tabular-nums text-gray-100">
              {estimateCaloriesBurned()}
              <span className="text-base text-gray-500"> kcal</span>
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/dashboard" className="btn-primary">
            Back to overview
          </Link>
          <Link href="/progress" className="btn-secondary">
            View progress
          </Link>
        </div>
      </main>
    );
  }

  const currentExercise = todayWorkout.exercises[currentExerciseIndex];
  const totalSets = getTotalSets();
  const completedSets = getCompletedSets();

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Page header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">{todayWorkout.name}</h1>
          <p className="text-meta mt-2">
            Exercise {currentExerciseIndex + 1} of {todayWorkout.exercises.length}
            <span className="text-gray-600"> · </span>
            {completedSets} / {totalSets} sets
          </p>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="font-mono text-2xl leading-none tabular-nums text-gray-100">{formatTime(totalTime)}</p>
            <p className="mt-1 text-xs text-gray-400">Elapsed</p>
          </div>
          <Link href="/dashboard" className="btn-ghost" aria-label="Exit workout">
            <X className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
            Exit
          </Link>
        </div>
      </div>

      {/* Session progress */}
      <div className="mb-8 h-1 overflow-hidden rounded-sm bg-gray-700">
        <div
          className="h-full origin-left bg-gray-300 transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${completedSets / totalSets})` }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {/* Start */}
          {!workoutStartTime && (
            <div className="card-base flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-medium text-gray-100">{todayWorkout.exercises.length} exercises</h2>
                <p className="text-meta mt-1">
                  {totalSets} sets · about {todayWorkout.estimatedDuration} min
                </p>
              </div>
              <button onClick={startWorkout} className="btn-primary">
                <Play className="h-4 w-4" strokeWidth={1.5} />
                Start workout
              </button>
            </div>
          )}

          {/* Rest timer */}
          {isResting && (
            <div className="card-base ping-lime flex flex-col items-center py-14 text-center">
              <p className="text-sm text-gray-400">Rest</p>
              <p className="type-display mt-3 font-mono text-[120px] sm:text-[160px] leading-none tabular-nums text-primary-500">
                {formatTime(restTimeLeft)}
              </p>
              <p className="text-meta mt-4">
                Next: set {currentSetIndex + 1} of {currentExercise.sets}, {currentExercise.name}
              </p>
              <button onClick={skipRest} className="btn-secondary mt-8">
                <SkipForward className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                Skip rest
              </button>
            </div>
          )}

          {/* Current exercise */}
          {workoutStartTime && !isResting && (
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-gray-800">
              <div className="p-6">
                <div className="mb-6 flex items-start justify-between gap-6">
                  <div className="min-w-0">
                    <p className="text-sm capitalize text-gray-400">{currentExercise.muscleGroup}</p>
                    <h2 className="mt-1 text-2xl font-medium text-gray-100">{currentExercise.name}</h2>
                    <p className="mt-1 text-sm capitalize text-gray-400">{currentExercise.equipment}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm text-gray-400">Set</p>
                    <p className="mt-1 font-mono text-[40px] font-medium leading-none tabular-nums">
                      <span className="text-primary-500">{currentSetIndex + 1}</span>
                      <span className="text-gray-500">/{currentExercise.sets}</span>
                    </p>
                    <p className="text-meta mt-2">{currentExercise.reps} reps</p>
                  </div>
                </div>

                {currentExercise.instructions && (
                  <div className="surface-raised mb-6 p-4">
                    <p className="text-sm leading-relaxed text-gray-300">{currentExercise.instructions}</p>
                  </div>
                )}

                {/* Inputs */}
                <div className="mb-6 grid grid-cols-2 gap-4">
                  <div>
                    <label className="label-base">Reps done</label>
                    <input
                      type="number"
                      value={repsInput}
                      onChange={(e) => setRepsInput(e.target.value)}
                      placeholder={currentExercise.reps}
                      className="input-base h-14 text-center font-mono text-xl tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="label-base">
                      Weight <span className="font-normal text-gray-500">optional</span>
                    </label>
                    <input
                      type="number"
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      placeholder="lbs"
                      className="input-base h-14 text-center font-mono text-xl tabular-nums"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button onClick={completeSet} className="btn-accent h-14 flex-1 text-base">
                    <Check className="h-4 w-4" strokeWidth={1.5} />
                    Complete set
                  </button>
                  <button
                    onClick={skipExercise}
                    className="btn-secondary h-12"
                    title="Skip exercise"
                  >
                    <SkipForward className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                    <span className="hidden sm:inline">Skip</span>
                  </button>
                </div>
              </div>

              {/* Set progress */}
              <div className="flex items-center gap-2 border-t border-white/[0.08] bg-gray-950/40 px-6 py-4">
                {Array.from({ length: currentExercise.sets }).map((_, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      'h-1.5 flex-1 rounded-sm',
                      idx < currentSetIndex ? 'bg-gray-300' :
                      idx === currentSetIndex ? 'bg-primary-500' : 'bg-gray-700'
                    )}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Queue */}
        <aside className="h-fit overflow-hidden rounded-2xl border border-white/[0.08] bg-gray-800">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
            <h3 className="text-sm font-medium text-gray-100">Queue</h3>
            <span className="text-meta">{todayWorkout.exercises.length} exercises</span>
          </div>
          <ol className="p-2">
            {todayWorkout.exercises.map((exercise, idx) => {
              const progress = exerciseProgress[idx];
              const isActive = idx === currentExerciseIndex;
              const isCompleted = progress?.completed;

              return (
                <li
                  key={idx}
                  className={cn(
                    'relative flex items-center gap-3 rounded-[10px] px-3 py-2.5',
                    isActive && 'bg-gray-700'
                  )}
                >
                  {isActive && (
                    <span className="absolute inset-y-2 left-0 w-0.5 rounded-sm bg-primary-500" aria-hidden />
                  )}
                  <span className="flex w-6 shrink-0 justify-center">
                    {isCompleted ? (
                      <Check className="h-4 w-4 text-[#4cc38a]" strokeWidth={1.5} />
                    ) : (
                      <span className={cn('font-mono text-xs tabular-nums', isActive ? 'text-gray-100' : 'text-gray-500')}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn('truncate text-sm', isCompleted ? 'text-gray-400' : 'text-gray-100')}>
                      {exercise.name}
                    </p>
                    <p className="text-meta mt-0.5">
                      {exercise.sets} × {exercise.reps}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </main>
  );
}
