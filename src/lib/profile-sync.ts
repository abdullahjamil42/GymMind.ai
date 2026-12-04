import mongoose from 'mongoose';

/** The Profile page stores goals and levels in its own vocabulary; the rest of the app uses these. */
const GOAL_MAP: Record<string, string> = {
  lose_weight: 'lose-weight',
  build_muscle: 'build-muscle',
  get_stronger: 'gain-strength',
  improve_endurance: 'improve-endurance',
  stay_healthy: 'maintain-fitness',
  compete: 'gain-strength',
};
const GOALS = ['lose-weight', 'build-muscle', 'gain-strength', 'improve-endurance', 'maintain-fitness', 'general-health'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];

export function normalizeGoal(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  if (GOALS.includes(v)) return v;
  return GOAL_MAP[v];
}

export function normalizeLevel(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  if (v === 'expert') return 'advanced';
  return LEVELS.includes(v) ? v : undefined;
}

/**
 * The user record, with gaps filled from what they entered on the Profile page.
 * Onboarding data wins when present.
 */
export async function withProfileFallback<T extends Record<string, any>>(user: T): Promise<T> {
  const out: Record<string, any> = { ...user };
  try {
    const p = await mongoose.connection.collection('userprofiles').findOne({ userId: String(user._id) });
    if (p) {
      out.fitnessGoal = normalizeGoal(user.fitnessGoal) ?? normalizeGoal(p.fitnessGoal);
      out.experienceLevel = normalizeLevel(user.experienceLevel) ?? normalizeLevel(p.experienceLevel);
      out.height = user.height || p.height;
      out.weight = user.weight || p.weight;
    }
  } catch {
    // Fall back to the user record alone
  }
  out.fitnessGoal = normalizeGoal(out.fitnessGoal);
  out.experienceLevel = normalizeLevel(out.experienceLevel);
  return out as T;
}
