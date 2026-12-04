'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  MessageSquare,
  Dumbbell,
  CalendarDays,
  LineChart,
  Utensils,
  ScanLine,
  Loader2,
  User,
  Check,
  ChevronRight,
} from 'lucide-react';
import ChatModal from './ChatModal';
import { checkProfileCompletion, getProfileCompletionMessage, type ProfileCompletionStatus } from '@/lib/utils/profileCompletion';

export default function DashboardPage() {
  const [chatOpen, setChatOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [profileStatus, setProfileStatus] = useState<ProfileCompletionStatus | null>(null);
  const [motivationQuote, setMotivationQuote] = useState('');
  const [nutritionStats, setNutritionStats] = useState({
    todayCalories: 0,
    weeklyMeals: 0,
    calorieGoal: 2200
  });
  const [progressStats, setProgressStats] = useState({
    workoutsThisWeek: 0,
    workoutsLastWeek: 0,
    currentStreak: 0,
    totalDuration: 0,
    recentWorkouts: [] as Array<{ date: string; workoutName: string }>
  });
  const { data: session, status } = useSession();
  const router = useRouter();

  // Gym motivation quotes
  const gymQuotes = [
    "The only bad workout is the one that didn't happen.",
    "Your body can do it. It's your mind you have to convince.",
    "Champions train, losers complain.",
    "Success isn't given. It's earned in the gym.",
    "The pain you feel today will be the strength you feel tomorrow.",
    "Don't wish for it, work for it.",
    "Sweat is just fat crying.",
    "Train like a beast, look like a beauty.",
    "The gym is your therapy session.",
    "Stronger than yesterday, weaker than tomorrow.",
    "Results happen over time, not overnight.",
    "Discipline is doing what needs to be done, even when you don't want to do it.",
    "Your only competition is who you were yesterday.",
    "Great things never come from comfort zones.",
    "The hardest lift of all is lifting your butt off the couch.",
    "Fitness is not about being better than someone else, it's about being better than you used to be.",
    "Train hard, stay humble.",
    "Push yourself because no one else is going to do it for you.",
    "The body achieves what the mind believes.",
    "Every workout is progress, no matter how small."
  ];

  // Set random quote on component mount
  useEffect(() => {
    const randomQuote = gymQuotes[Math.floor(Math.random() * gymQuotes.length)];
    setMotivationQuote(randomQuote);
  }, []); // gymQuotes is static, so it's safe to omit from dependencies

  // Fetch all stats
  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        // Fetch nutrition stats
        const today = new Date().toISOString().split('T')[0];
        const nutritionRes = await fetch(`/api/nutrition?date=${today}`);
        const nutritionData = await nutritionRes.json();
        
        if (nutritionData.success) {
          setNutritionStats(prev => ({
            ...prev,
            todayCalories: nutritionData.dailyTotals?.calories || 0,
            weeklyMeals: nutritionData.meals?.length || 0
          }));
        }

        // Fetch progress stats (get last 30 days for recent activity)
        const progressRes = await fetch('/api/progress?range=30');
        const progressData = await progressRes.json();
        
        if (progressData.success) {
          const workoutEntries = (progressData.entries || [])
            .filter((e: any) => e.type === 'workout');
          
          // Calculate this week's workouts
          const now = new Date();
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - now.getDay());
          weekStart.setHours(0, 0, 0, 0);
          
          const thisWeekWorkouts = workoutEntries.filter((e: any) => 
            new Date(e.date) >= weekStart
          );
          
          setProgressStats({
            workoutsThisWeek: thisWeekWorkouts.length,
            workoutsLastWeek: 0,
            currentStreak: progressData.stats?.currentStreak || 0,
            totalDuration: progressData.stats?.totalDuration || 0,
            recentWorkouts: workoutEntries
              .slice(0, 5)
              .map((e: any) => ({
                date: new Date(e.date).toLocaleDateString(),
                workoutName: e.data?.workoutName || 'Workout'
              }))
          });
        }

        // Fetch user profile to check completion
        const profileRes = await fetch('/api/user/profile');
        if (profileRes.ok) {
          const profileData = await profileRes.json();
          if (profileData.success && profileData.profile) {
            setUserProfile(profileData.profile);
            const status = checkProfileCompletion(profileData.profile);
            setProfileStatus(status);
          } else {
            // No profile found, definitely incomplete
            const status = checkProfileCompletion(null);
            setProfileStatus(status);
          }
        } else {
          // Error fetching profile, assume incomplete
          const status = checkProfileCompletion(null);
          setProfileStatus(status);
        }
      } catch (err) {
        console.error('Error fetching stats:', err);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated') {
      fetchStats();
    } else if (status !== 'loading') {
      setLoading(false);
    }
  }, [status]);

  if (status === 'loading' || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          Loading overview
        </div>
      </div>
    );
  }

  const quickActions = [
    { href: '/workout-session', icon: Dumbbell, title: 'Start workout', description: 'Log today’s session', primary: true },
    { href: '/workout-plan', icon: CalendarDays, title: 'View plan', description: 'Your weekly schedule' },
    { href: '/progress', icon: LineChart, title: 'Progress', description: 'Workouts, weight and streaks' },
    { href: '/nutrition', icon: Utensils, title: 'Nutrition', description: 'Log meals and macros' },
    { href: '/form-check', icon: ScanLine, title: 'Form check', description: 'Upload a set for analysis' },
    { href: '/profile', icon: User, title: 'Edit profile', description: 'Body stats and goals' }
  ];

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const stats = [
    { label: 'Workouts', value: progressStats.workoutsThisWeek.toLocaleString(), unit: '', context: 'this week', accent: true },
    { label: 'Streak', value: progressStats.currentStreak.toLocaleString(), unit: 'd', context: 'days in a row' },
    { label: 'Training time', value: (Math.round(progressStats.totalDuration / 60) || 0).toLocaleString(), unit: 'h', context: 'total logged' },
    { label: 'Calories', value: nutritionStats.todayCalories.toLocaleString(), unit: 'kcal', context: 'eaten today' },
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Page header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-meta mb-2">{todayLabel}</p>
          <h1 className="page-title">Overview</h1>
          {motivationQuote && (
            <p className="mt-2 max-w-xl text-sm text-gray-400">{motivationQuote}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setChatOpen(true)} className="btn-secondary">
            <MessageSquare className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
            Ask coach
          </button>
          <Link href="/workout-session" className="btn-primary">
            <Dumbbell className="h-4 w-4" strokeWidth={1.5} />
            Start workout
          </Link>
        </div>
      </div>

      {/* Profile completion */}
      {profileStatus && !profileStatus.isComplete && (
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-gray-800 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400/80" aria-hidden="true" />
              <h2 className="text-sm font-medium text-gray-100">Complete your profile</h2>
              <span className="text-meta">{profileStatus.completionPercentage}%</span>
            </div>
            <p className="mb-3 text-sm text-gray-300">{getProfileCompletionMessage(profileStatus)}</p>
            <div className="h-1 w-full max-w-md overflow-hidden rounded-full bg-gray-700">
              <div
                className="h-1 rounded-full bg-amber-400/80"
                style={{ width: `${profileStatus.completionPercentage}%` }}
              />
            </div>
          </div>
          <Link href="/profile" className="btn-secondary h-9 whitespace-nowrap px-4">
            Complete profile
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: figures and activity */}
        <div className="space-y-6 lg:col-span-2">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] md:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-gray-800 p-5">
                <p className="text-sm text-gray-400">{stat.label}</p>
                <p className="mt-3 font-mono text-[32px] font-medium leading-none tabular-nums">
                  <span className={stat.accent ? 'text-primary-500' : 'text-gray-100'}>{stat.value}</span>
                  {stat.unit && <span className="ml-1 text-sm text-gray-400">{stat.unit}</span>}
                </p>
                <p className="mt-2 text-xs text-gray-500">{stat.context}</p>
              </div>
            ))}
          </div>

          {/* Recent activity */}
          <section className="card-base">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-medium text-gray-100">Recent activity</h2>
              {progressStats.recentWorkouts.length > 0 && (
                <Link href="/progress" className="btn-ghost -mr-3 h-8">
                  View all
                  <ChevronRight className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                </Link>
              )}
            </div>
            {progressStats.recentWorkouts.length > 0 ? (
              <ul className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
                {progressStats.recentWorkouts.map((workout, index) => (
                  <li key={index} className="flex h-14 items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <Dumbbell className="h-4 w-4 shrink-0 text-gray-400" strokeWidth={1.5} />
                      <p className="truncate text-sm text-gray-100">{workout.workoutName}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-6">
                      <span className="text-meta">{workout.date}</span>
                      <span className="flex items-center gap-1 text-xs text-[#4cc38a]">
                        <Check className="h-4 w-4" strokeWidth={1.5} />
                        Completed
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-start gap-4 border-t border-white/[0.08] pt-6">
                <div>
                  <p className="text-sm text-gray-100">No workouts logged yet</p>
                  <p className="mt-1 text-sm text-gray-400">Finished sessions show up here with their date</p>
                </div>
                <Link href="/workout-session" className="btn-secondary h-9 px-4">
                  Start your first workout
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* Right: shortcuts */}
        <section className="rounded-2xl border border-white/[0.08] bg-gray-800 p-3 lg:self-start">
          <h2 className="px-3 pb-2 pt-2 text-base font-medium text-gray-100">Shortcuts</h2>
          <ul className="space-y-0.5">
            {quickActions.map((action) => (
              <li key={action.href}>
                <Link
                  href={action.href}
                  className="group flex items-center gap-3 rounded-[10px] px-3 py-2.5 transition-colors duration-150 ease-out hover:bg-gray-700"
                >
                  <action.icon className="h-4 w-4 shrink-0 text-gray-400" strokeWidth={1.5} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-gray-100">{action.title}</span>
                    <span className="block truncate text-xs text-gray-400">{action.description}</span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-gray-500 transition-colors duration-150 ease-out group-hover:text-gray-300"
                    strokeWidth={1.5}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {chatOpen && <ChatModal onClose={() => setChatOpen(false)} />}
    </main>
  );
}
