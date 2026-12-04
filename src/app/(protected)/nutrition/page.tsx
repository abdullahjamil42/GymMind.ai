'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { localDateKey } from '@/lib/plan-week';
import { 
  Plus, 
  Loader2, 
  Utensils, 
  Coffee, 
  Sun, 
  Moon, 
  Cookie,
  Trash2,
} from 'lucide-react';

interface FoodItem {
  name: string;
  quantity: string;
  calories: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
  };
}

interface MealEntry {
  id: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  description: string;
  foods: FoodItem[];
  totalCalories: number;
  totalMacros: {
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  createdAt: string;
}

interface DailyTotals {
  calories: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
}

const MEAL_ICONS = {
  breakfast: Coffee,
  lunch: Sun,
  dinner: Moon,
  snack: Cookie,
};

const MEAL_LABELS = {
  breakfast: 'Breakfast',
  lunch: 'Lunch', 
  dinner: 'Dinner',
  snack: 'Snack',
};

export default function NutritionPage() {
  const { data: session, status } = useSession();
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [dailyTotals, setDailyTotals] = useState<DailyTotals>({ calories: 0, macros: { protein: 0, carbs: 0, fat: 0, fiber: 0 } });
  const [selectedDate, setSelectedDate] = useState(localDateKey());
  const [loading, setLoading] = useState(true);
  const [showAddMeal, setShowAddMeal] = useState(false);
  const [mealDescription, setMealDescription] = useState('');
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('breakfast');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // User goals (can be made dynamic later)
  const calorieGoal = 2200;
  const proteinGoal = 150;
  const carbGoal = 250;
  const fatGoal = 80;

  useEffect(() => {
    if (status === 'authenticated') {
      fetchNutritionData();
    }
  }, [status, selectedDate]);

  const fetchNutritionData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/nutrition?date=${selectedDate}`);
      const data = await response.json();
      
      if (data.success) {
        setMeals(data.meals || []);
        setDailyTotals(data.dailyTotals || { calories: 0, macros: { protein: 0, carbs: 0, fat: 0, fiber: 0 } });
      }
    } catch (err) {
      console.error('Error fetching nutrition data:', err);
    } finally {
      setLoading(false);
    }
  };

  const addMeal = async () => {
    if (!mealDescription.trim() || submitting) return;

    setSubmitting(true);
    setError('');

    try {
      const response = await fetch('/api/nutrition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: mealDescription.trim(),
          mealType,
          date: selectedDate,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to log meal');
      }

      // Add the new meal to the list
      setMeals(prev => [data.meal, ...prev]);
      
      // Update daily totals
      setDailyTotals(prev => ({
        calories: prev.calories + (data.meal.totalCalories || 0),
        macros: {
          protein: prev.macros.protein + (data.meal.totalMacros?.protein || 0),
          carbs: prev.macros.carbs + (data.meal.totalMacros?.carbs || 0),
          fat: prev.macros.fat + (data.meal.totalMacros?.fat || 0),
          fiber: prev.macros.fiber + (data.meal.totalMacros?.fiber || 0),
        },
      }));

      // Reset form
      setMealDescription('');
      setShowAddMeal(false);
    } catch (err: any) {
      setError(err.message || 'Failed to log meal');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteMeal = async (mealId: string) => {
    if (!confirm('Delete this meal?')) return;

    try {
      const response = await fetch(`/api/nutrition?id=${mealId}`, { method: 'DELETE' });
      const data = await response.json();

      if (data.success) {
        // Remove meal from list and update totals
        const deletedMeal = meals.find(m => m.id === mealId);
        if (deletedMeal) {
          setMeals(prev => prev.filter(m => m.id !== mealId));
          setDailyTotals(prev => ({
            calories: prev.calories - (deletedMeal.totalCalories || 0),
            macros: {
              protein: prev.macros.protein - (deletedMeal.totalMacros?.protein || 0),
              carbs: prev.macros.carbs - (deletedMeal.totalMacros?.carbs || 0),
              fat: prev.macros.fat - (deletedMeal.totalMacros?.fat || 0),
              fiber: prev.macros.fiber - (deletedMeal.totalMacros?.fiber || 0),
            },
          }));
        }
      }
    } catch (err) {
      console.error('Error deleting meal:', err);
    }
  };

  const getProgressPercentage = (current: number, goal: number) => {
    return Math.min((current / goal) * 100, 100);
  };

  const formatMacroProgress = (current: number, goal: number) => {
    return `${Math.round(current)}g / ${goal}g`;
  };

  if (status === 'loading' || loading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-[1440px] items-center justify-center px-6 py-8 lg:px-8">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Loading meals
        </div>
      </main>
    );
  }

  const caloriesLeft = calorieGoal - dailyTotals.calories;
  const macroRows = [
    { label: 'Protein', current: dailyTotals.macros.protein, goal: proteinGoal },
    { label: 'Carbs', current: dailyTotals.macros.carbs, goal: carbGoal },
    { label: 'Fat', current: dailyTotals.macros.fat, goal: fatGoal },
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Page header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Nutrition</h1>
          <p className="mt-1 text-sm text-gray-300">
            Describe a meal in plain words and the coach estimates its calories and macros
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            max={localDateKey()}
            onChange={(e) => {
              const v = e.target.value;
              // Ignore cleared input and future dates
              if (v && v <= localDateKey()) setSelectedDate(v);
            }}
            className="input-base h-9 w-auto font-mono tabular-nums [color-scheme:dark]"
            aria-label="Date"
          />
          {!showAddMeal && (
            <button onClick={() => setShowAddMeal(true)} className="btn-primary h-9 px-4">
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              Log meal
            </button>
          )}
        </div>
      </div>

      {/* Daily summary */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Calories: the key figure */}
        <section className="card-base">
          <p className="text-sm text-gray-300">Calories</p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-[32px] font-medium leading-none tabular-nums text-primary-500">
              {Math.round(dailyTotals.calories).toLocaleString()}
            </span>
            <span className="font-mono text-sm tabular-nums text-gray-400">
              / {calorieGoal.toLocaleString()} kcal
            </span>
          </div>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-gray-700">
            <div
              className="h-full rounded-full bg-primary-500 transition-[width] duration-300 ease-out"
              style={{ width: `${getProgressPercentage(dailyTotals.calories, calorieGoal)}%` }}
            />
          </div>
          <p className="text-meta mt-3">
            {caloriesLeft >= 0
              ? `${Math.round(caloriesLeft).toLocaleString()} kcal left of daily goal`
              : `${Math.round(-caloriesLeft).toLocaleString()} kcal over daily goal`}
          </p>
        </section>

        {/* Macros */}
        <section className="card-base lg:col-span-2">
          <p className="text-sm text-gray-300">Macros</p>
          <div className="mt-4 space-y-4">
            {macroRows.map((m) => (
              <div key={m.label} className="grid grid-cols-[64px_1fr_auto] items-center gap-4">
                <span className="text-sm text-gray-100">{m.label}</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-gray-700">
                  <div
                    className="h-full rounded-full bg-gray-300 transition-[width] duration-300 ease-out"
                    style={{ width: `${getProgressPercentage(m.current, m.goal)}%` }}
                  />
                </div>
                <span className="w-28 text-right font-mono text-sm tabular-nums text-gray-300">
                  {formatMacroProgress(m.current, m.goal)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Add meal form */}
      {showAddMeal && (
        <section className="card-base mb-6">
          <h2 className="mb-4 text-base font-medium text-gray-100">Log a meal</h2>

          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(MEAL_LABELS) as Array<keyof typeof MEAL_LABELS>).map((type) => {
              const Icon = MEAL_ICONS[type];
              const active = mealType === type;
              return (
                <button
                  key={type}
                  onClick={() => setMealType(type)}
                  aria-pressed={active}
                  className={`flex h-10 items-center justify-center gap-2 rounded-[10px] border text-sm transition-colors duration-150 ease-out ${
                    active
                      ? 'border-primary-500/60 bg-gray-700 text-gray-100'
                      : 'border-white/[0.08] bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-gray-100'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-primary-500' : 'text-gray-400'}`}
                    strokeWidth={1.5}
                  />
                  {MEAL_LABELS[type]}
                </button>
              );
            })}
          </div>

          <label htmlFor="meal-description" className="label-base">
            What did you eat
          </label>
          <textarea
            id="meal-description"
            value={mealDescription}
            onChange={(e) => setMealDescription(e.target.value)}
            placeholder="Grilled chicken breast, a cup of brown rice, steamed broccoli"
            rows={3}
            className="input-base mb-4 resize-none"
          />

          {error && (
            <div className="mb-4 rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-2.5 text-sm text-[#e5484d]">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={addMeal}
              disabled={!mealDescription.trim() || submitting}
              className="btn-primary"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                  Estimating
                </>
              ) : (
                <>
                  <Utensils className="h-4 w-4" strokeWidth={1.5} />
                  Log meal
                </>
              )}
            </button>
            <button
              onClick={() => {
                setShowAddMeal(false);
                setMealDescription('');
                setError('');
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Meals list */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-base font-medium text-gray-100">Meals</h2>
          <span className="text-meta">{meals.length} logged</span>
        </div>

        {meals.length === 0 ? (
          <div className="card-base py-12 text-center">
            <Utensils className="mx-auto mb-3 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
            <p className="text-sm text-gray-100">No meals logged for this day</p>
            <p className="mt-1 text-sm text-gray-400">Log a meal to start counting toward your goals</p>
          </div>
        ) : (
          <div className="space-y-3">
            {meals.map((meal) => {
              const Icon = MEAL_ICONS[meal.mealType];
              return (
                <article key={meal.id} className="card-base p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-gray-700">
                        <Icon className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-medium text-gray-100">{MEAL_LABELS[meal.mealType]}</h3>
                        <p className="mt-0.5 text-sm text-gray-300">{meal.description}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-start gap-2">
                      <div className="text-right">
                        <div className="font-mono text-base font-medium tabular-nums text-gray-100">
                          {meal.totalCalories} kcal
                        </div>
                        <div className="text-meta mt-1">
                          P {Math.round(meal.totalMacros?.protein || 0)}g · C{' '}
                          {Math.round(meal.totalMacros?.carbs || 0)}g · F{' '}
                          {Math.round(meal.totalMacros?.fat || 0)}g
                        </div>
                      </div>
                      <button
                        onClick={() => deleteMeal(meal.id)}
                        className="btn-ghost h-8 w-8 px-0 text-gray-400 hover:text-[#e5484d]"
                        aria-label="Delete meal"
                        title="Delete meal"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  {/* Food items */}
                  {meal.foods && meal.foods.length > 0 && (
                    <ul className="mt-4 divide-y divide-white/[0.08] border-t border-white/[0.08] pl-11">
                      {meal.foods.map((food, idx) => (
                        <li key={idx} className="flex items-center justify-between gap-4 py-2 text-sm">
                          <span className="min-w-0 truncate text-gray-200">
                            <span className="capitalize">{food.name}</span>
                            <span className="ml-2 text-gray-400">{food.quantity}</span>
                          </span>
                          <span className="shrink-0 font-mono tabular-nums text-gray-300">
                            {food.calories} kcal
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
