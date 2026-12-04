'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
  Loader2,
  BarChart3,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertTriangle,
  Dumbbell,
  Plus,
  Trash2
} from 'lucide-react';

interface ExerciseInput {
  name: string;
  sets: number;
  reps: string;
}

interface DayRoutine {
  day: string;
  exercises: ExerciseInput[];
}

interface MuscleBalance {
  group: string;
  weeklyVolume: number;
  status: 'optimal' | 'low' | 'high';
  recommendation: string;
}

interface AnalysisResult {
  overallScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  muscleGroupBalance: MuscleBalance[];
  tips: string[];
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const SAMPLE_EXERCISES = [
  'Bench Press', 'Squat', 'Deadlift', 'Pull-up', 'Overhead Press',
  'Barbell Row', 'Dumbbell Curl', 'Tricep Extension', 'Leg Press',
  'Lat Pulldown', 'Lunges', 'Plank', 'Cable Fly', 'Face Pull'
];

export default function RoutineAnalyzerPage() {
  const { data: session, status } = useSession();
  const [routine, setRoutine] = useState<DayRoutine[]>([]);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [showAddExercise, setShowAddExercise] = useState<string | null>(null);
  const [newExercise, setNewExercise] = useState({ name: '', sets: 3, reps: '10' });

  // Load existing routine
  useEffect(() => {
    if (status === 'authenticated') {
      fetchExistingRoutine();
    }
  }, [status]);

  const fetchExistingRoutine = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/workout-plan/generate');
      const data = await response.json();
      
      if (data.success && data.workoutPlan?.weeklyPlan) {
        const loadedRoutine: DayRoutine[] = data.workoutPlan.weeklyPlan.map((day: any) => ({
          day: day.day.charAt(0).toUpperCase() + day.day.slice(1),
          exercises: day.exercises.map((ex: any) => ({
            name: ex.name,
            sets: ex.sets,
            reps: ex.reps,
          })),
        }));
        setRoutine(loadedRoutine);
      } else {
        // Initialize empty routine
        setRoutine(DAYS.map(day => ({ day, exercises: [] })));
      }
    } catch (err) {
      console.error('Error fetching routine:', err);
      setRoutine(DAYS.map(day => ({ day, exercises: [] })));
    } finally {
      setLoading(false);
    }
  };

  const analyzeRoutine = async () => {
    const hasExercises = routine.some(day => day.exercises.length > 0);
    if (!hasExercises) {
      setError('Please add at least one exercise to analyze.');
      return;
    }

    setAnalyzing(true);
    setError('');

    try {
      const response = await fetch('/api/routine-analyzer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ routine }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      setAnalysisResult(data.analysis);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze routine');
    } finally {
      setAnalyzing(false);
    }
  };

  const addExercise = (dayName: string) => {
    if (!newExercise.name.trim()) return;

    setRoutine(prev => prev.map(day => 
      day.day === dayName
        ? { ...day, exercises: [...day.exercises, { ...newExercise }] }
        : day
    ));
    setNewExercise({ name: '', sets: 3, reps: '10' });
    setShowAddExercise(null);
  };

  const removeExercise = (dayName: string, exerciseIndex: number) => {
    setRoutine(prev => prev.map(day =>
      day.day === dayName
        ? { ...day, exercises: day.exercises.filter((_, idx) => idx !== exerciseIndex) }
        : day
    ));
  };


  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-[#4cc38a]';
    if (score >= 60) return 'text-[#d6a54a]';
    return 'text-[#e5484d]';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Well balanced';
    if (score >= 60) return 'Some gaps';
    return 'Needs rework';
  };

  const getStatusIcon = (status: 'optimal' | 'low' | 'high') => {
    switch (status) {
      case 'optimal': return <CheckCircle className="h-4 w-4 text-gray-400" strokeWidth={1.5} />;
      case 'low': return <TrendingDown className="h-4 w-4 text-[#d6a54a]" strokeWidth={1.5} />;
      case 'high': return <TrendingUp className="h-4 w-4 text-[#e5484d]" strokeWidth={1.5} />;
    }
  };

  const getStatusLabel = (status: 'optimal' | 'low' | 'high') => {
    switch (status) {
      case 'optimal': return { text: 'On target', className: 'text-gray-400' };
      case 'low': return { text: 'Low', className: 'text-[#d6a54a]' };
      case 'high': return { text: 'High', className: 'text-[#e5484d]' };
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-gray-400" strokeWidth={1.5} />
      </div>
    );
  }

  const totalSets = routine.reduce(
    (sum, day) => sum + day.exercises.reduce((s, ex) => s + (Number(ex.sets) || 0), 0),
    0
  );
  const trainingDays = routine.filter((day) => day.exercises.length > 0).length;

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Page header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Routine analyzer</h1>
          <p className="mt-2 text-sm text-gray-300">
            Lay out your week and see weekly sets per muscle group, gaps and fixes
          </p>
        </div>
        <button onClick={analyzeRoutine} disabled={analyzing} className="btn-primary">
          {analyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              Analyzing
            </>
          ) : (
            <>
              <BarChart3 className="h-4 w-4" strokeWidth={1.5} />
              Analyze routine
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2 rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-sm text-gray-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#e5484d]" strokeWidth={1.5} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Routine editor */}
        <section className="rounded-2xl border border-white/[0.08] bg-gray-800">
          <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-5">
            <h2 className="flex items-center gap-2 text-sm font-medium text-gray-100">
              <Dumbbell className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
              Weekly routine
            </h2>
            <span className="text-meta">
              {trainingDays} days · {totalSets} sets
            </span>
          </div>

          <div className="divide-y divide-white/[0.08]">
            {routine.map((day) => (
              <div key={day.day} className="px-5 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-medium text-gray-100">{day.day}</h3>
                  <span className="text-meta">
                    {day.exercises.length} {day.exercises.length === 1 ? 'exercise' : 'exercises'}
                  </span>
                </div>

                <div className="space-y-1">
                  {day.exercises.length === 0 ? (
                    <p className="py-1 text-sm text-gray-500">Rest day</p>
                  ) : (
                    day.exercises.map((exercise, idx) => (
                      <div
                        key={idx}
                        className="group flex h-10 items-center justify-between rounded-lg px-3 transition-colors duration-150 ease-out hover:bg-gray-700"
                      >
                        <p className="truncate text-sm text-gray-100">{exercise.name}</p>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs tabular-nums text-gray-300">
                            {exercise.sets} × {exercise.reps}
                          </span>
                          <button
                            onClick={() => removeExercise(day.day, idx)}
                            aria-label={`Remove ${exercise.name}`}
                            className="rounded-md p-1 text-gray-400 transition-colors duration-150 ease-out hover:text-[#e5484d]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}

                  {showAddExercise === day.day ? (
                    <div className="mt-2 space-y-2 rounded-xl border border-white/[0.08] bg-gray-900 p-3">
                      <input
                        type="text"
                        value={newExercise.name}
                        onChange={(e) => setNewExercise(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Exercise"
                        aria-label="Exercise name"
                        className="input-base h-9"
                        list="exercises-list"
                      />
                      <datalist id="exercises-list">
                        {SAMPLE_EXERCISES.map(ex => <option key={ex} value={ex} />)}
                      </datalist>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={newExercise.sets}
                          onChange={(e) => setNewExercise(prev => ({ ...prev, sets: parseInt(e.target.value) || 3 }))}
                          className="input-base h-9 w-20 text-center font-mono tabular-nums"
                          placeholder="Sets"
                          aria-label="Sets"
                        />
                        <input
                          type="text"
                          value={newExercise.reps}
                          onChange={(e) => setNewExercise(prev => ({ ...prev, reps: e.target.value }))}
                          className="input-base h-9 w-20 text-center font-mono tabular-nums"
                          placeholder="Reps"
                          aria-label="Reps"
                        />
                        <button
                          onClick={() => addExercise(day.day)}
                          className="btn-primary h-9 flex-1 px-3"
                        >
                          Add
                        </button>
                        <button
                          onClick={() => setShowAddExercise(null)}
                          className="btn-ghost"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowAddExercise(day.day)}
                      className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-700 hover:text-gray-100"
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.5} />
                      Add exercise
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Analysis results */}
        <section className="space-y-6">
          {!analysisResult ? (
            <div className="card-base flex flex-col items-center py-16 text-center">
              <BarChart3 className="mb-4 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
              <h3 className="mb-1 text-[15px] font-medium text-gray-100">No analysis yet</h3>
              <p className="max-w-xs text-sm text-gray-400">
                Add your exercises, then choose Analyze routine to see volume per muscle group and what to change
              </p>
            </div>
          ) : (
            <>
              {/* Overall score and summary */}
              <div className="card-base">
                <div className="flex items-end justify-between gap-6">
                  <div>
                    <p className="mb-2 text-sm text-gray-300">Routine score</p>
                    <p className="font-mono text-5xl font-medium leading-none tabular-nums text-primary-500">
                      {analysisResult.overallScore}
                      <span className="ml-1 text-2xl text-gray-400">/100</span>
                    </p>
                  </div>
                  <p className={`text-sm ${getScoreColor(analysisResult.overallScore)}`}>
                    {getScoreLabel(analysisResult.overallScore)}
                  </p>
                </div>
                <p className="mt-6 border-t border-white/[0.08] pt-4 text-[15px] leading-relaxed text-gray-300">
                  {analysisResult.summary}
                </p>
              </div>

              {/* Muscle balance: ranked by weekly sets */}
              <div className="card-base">
                <div className="mb-4 flex items-baseline justify-between">
                  <h3 className="text-[15px] font-medium text-gray-100">Muscle group balance</h3>
                  <span className="text-meta">Sets per week</span>
                </div>
                <ul className="space-y-4">
                  {[...analysisResult.muscleGroupBalance]
                    .sort((a, b) => b.weeklyVolume - a.weeklyVolume)
                    .map((muscle, idx) => {
                      const label = getStatusLabel(muscle.status);
                      return (
                        <li key={idx}>
                          <div className="mb-2 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-2">
                              {getStatusIcon(muscle.status)}
                              <span className="text-sm text-gray-100">{muscle.group}</span>
                              <span className={`text-xs ${label.className}`}>{label.text}</span>
                            </div>
                            <span className="font-mono text-sm tabular-nums text-gray-100">
                              {muscle.weeklyVolume}
                            </span>
                          </div>
                          <div className="h-1 overflow-hidden rounded-sm bg-gray-700">
                            <div
                              className="h-full bg-gray-300"
                              style={{ width: `${Math.min((muscle.weeklyVolume / 20) * 100, 100)}%` }}
                            />
                          </div>
                          <p className="mt-2 text-sm text-gray-400">{muscle.recommendation}</p>
                        </li>
                      );
                    })}
                </ul>
              </div>

              {/* Strengths and weaknesses */}
              <div className="card-base grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <h4 className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-100">
                    <CheckCircle className="h-4 w-4 text-[#4cc38a]" strokeWidth={1.5} />
                    Strengths
                  </h4>
                  <ul className="space-y-2">
                    {analysisResult.strengths.map((strength, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                        <span className="mt-2 h-1 w-1 flex-shrink-0 rounded-full bg-gray-500" />
                        {strength}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-100">
                    <AlertTriangle className="h-4 w-4 text-[#d6a54a]" strokeWidth={1.5} />
                    Gaps
                  </h4>
                  <ul className="space-y-2">
                    {analysisResult.weaknesses.map((weakness, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                        <span className="mt-2 h-1 w-1 flex-shrink-0 rounded-full bg-gray-500" />
                        {weakness}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Tips */}
              <div className="card-base">
                <h4 className="mb-3 text-[15px] font-medium text-gray-100">What to change</h4>
                <ol className="space-y-2">
                  {analysisResult.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-gray-300">
                      <span className="text-meta mt-0.5 w-4 flex-shrink-0">{idx + 1}</span>
                      {tip}
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
