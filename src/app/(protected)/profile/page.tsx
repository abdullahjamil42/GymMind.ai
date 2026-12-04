'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Pencil, X, Loader2 } from 'lucide-react';

interface UserProfile {
  name: string;
  email: string;
  age?: number;
  height?: number;
  weight?: number;
  fitnessGoal?: string;
  experienceLevel?: string;
  location?: string;
  bio?: string;
}

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    email: ''
  });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      fetchProfile();
    }
  }, [status, session]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/user/profile');
      const data = await response.json();
      
      if (data.success) {
        setProfile({
          name: data.profile.name || session?.user?.name || '',
          email: data.profile.email || session?.user?.email || '',
          age: data.profile.age,
          height: data.profile.height,
          weight: data.profile.weight,
          fitnessGoal: data.profile.fitnessGoal,
          experienceLevel: data.profile.experienceLevel,
          location: data.profile.location,
          bio: data.profile.bio
        });
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      setError('');
      
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }
      
      // Update session if name changed
      if (profile.name !== session?.user?.name) {
        await update({ name: profile.name });
      }
      
      setEditing(false);
    } catch (err: any) {
      setError(err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof UserProfile, value: string | number) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  if (status === 'loading' || loading) {
    return (
      <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="flex items-center gap-3 py-24">
          <Loader2 className="h-4 w-4 animate-spin text-gray-400" strokeWidth={1.5} />
          <p className="text-sm text-gray-400">Loading profile</p>
        </div>
      </main>
    );
  }

  const initial = (profile.name || profile.email || '?').charAt(0).toUpperCase();

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      <div className="max-w-[720px]">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="page-title">Profile</h1>
            <p className="mt-2 text-sm text-gray-300">
              Your coach reads these numbers when it builds plans and meal targets
            </p>
          </div>
          <div className="flex items-center gap-2">
            {editing ? (
              <>
                <button onClick={() => setEditing(false)} className="btn-ghost h-11" disabled={saving}>
                  <X className="h-4 w-4" strokeWidth={1.5} />
                  Cancel
                </button>
                <button onClick={saveProfile} disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                  Save changes
                </button>
              </>
            ) : (
              <button onClick={() => setEditing(true)} className="btn-secondary">
                <Pencil className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                Edit profile
              </button>
            )}
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-3 text-sm text-[#ff9592]"
          >
            {error}
          </div>
        )}

        {/* Identity */}
        <div className="mt-8 flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-gray-700 text-lg font-medium text-gray-100">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-medium text-gray-100">{profile.name || 'User'}</p>
            <p className="truncate text-sm text-gray-400">{profile.email}</p>
          </div>
        </div>

        {/* Account */}
        <section className="card-base mt-8">
          <h2 className="text-base font-medium text-gray-100">Account</h2>
          <div className="mt-4 divide-y divide-white/[0.08]">
            <Row label="Name">
              {editing ? (
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="input-base"
                />
              ) : (
                <Value set={!!profile.name}>{profile.name || 'Not set'}</Value>
              )}
            </Row>

            <Row label="Email" hint="Can't be changed">
              <Value set>{profile.email}</Value>
            </Row>

            <Row label="Location">
              {editing ? (
                <input
                  type="text"
                  value={profile.location || ''}
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  className="input-base"
                  placeholder="City, country"
                />
              ) : (
                <Value set={!!profile.location}>{profile.location || 'Not set'}</Value>
              )}
            </Row>

            <Row label="Bio">
              {editing ? (
                <textarea
                  value={profile.bio || ''}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  rows={3}
                  className="input-base resize-none"
                  placeholder="Training history, what you're working toward"
                />
              ) : (
                <Value set={!!profile.bio}>{profile.bio || 'No bio yet'}</Value>
              )}
            </Row>
          </div>
        </section>

        {/* Body and training */}
        <section className="card-base mt-6">
          <h2 className="text-base font-medium text-gray-100">Body and training</h2>
          <div className="mt-4 divide-y divide-white/[0.08]">
            <Row label="Age">
              {editing ? (
                <input
                  type="number"
                  value={profile.age || ''}
                  onChange={(e) => handleInputChange('age', parseInt(e.target.value) || '')}
                  className="input-base font-mono tabular-nums"
                  placeholder="28"
                />
              ) : (
                <Value set={!!profile.age} mono>
                  {profile.age ? `${profile.age} years` : 'Not set'}
                </Value>
              )}
            </Row>

            <Row label="Height">
              {editing ? (
                <input
                  type="number"
                  value={profile.height || ''}
                  onChange={(e) => handleInputChange('height', parseInt(e.target.value) || '')}
                  className="input-base font-mono tabular-nums"
                  placeholder="170 cm"
                />
              ) : (
                <Value set={!!profile.height} mono>
                  {profile.height ? `${profile.height} cm` : 'Not set'}
                </Value>
              )}
            </Row>

            <Row label="Weight">
              {editing ? (
                <input
                  type="number"
                  value={profile.weight || ''}
                  onChange={(e) => handleInputChange('weight', parseInt(e.target.value) || '')}
                  className="input-base font-mono tabular-nums"
                  placeholder="70 kg"
                />
              ) : (
                <Value set={!!profile.weight} mono>
                  {profile.weight ? `${profile.weight} kg` : 'Not set'}
                </Value>
              )}
            </Row>

            <Row label="Goal">
              {editing ? (
                <select
                  value={profile.fitnessGoal || ''}
                  onChange={(e) => handleInputChange('fitnessGoal', e.target.value)}
                  className="input-base"
                >
                  <option value="">Select a goal</option>
                  <option value="lose_weight">Lose weight</option>
                  <option value="build_muscle">Build muscle</option>
                  <option value="get_stronger">Get stronger</option>
                  <option value="improve_endurance">Improve endurance</option>
                  <option value="stay_healthy">Stay healthy</option>
                  <option value="compete">Compete</option>
                </select>
              ) : (
                <Value set={!!profile.fitnessGoal} className="first-letter:uppercase">
                  {profile.fitnessGoal?.replace('_', ' ') || 'Not set'}
                </Value>
              )}
            </Row>

            <Row label="Experience">
              {editing ? (
                <select
                  value={profile.experienceLevel || ''}
                  onChange={(e) => handleInputChange('experienceLevel', e.target.value)}
                  className="input-base"
                >
                  <option value="">Select level</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </select>
              ) : (
                <Value set={!!profile.experienceLevel} className="first-letter:uppercase">
                  {profile.experienceLevel || 'Not set'}
                </Value>
              )}
            </Row>
          </div>
        </section>
      </div>
    </main>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[160px_1fr] sm:items-center sm:gap-6">
      <div>
        <p className="text-sm text-gray-300">{label}</p>
        {hint && <p className="text-meta mt-0.5">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Value({
  set,
  mono,
  className = '',
  children,
}: {
  set: boolean;
  mono?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      className={`text-sm ${set ? 'text-gray-100' : 'text-gray-400'} ${
        mono && set ? 'font-mono tabular-nums' : ''
      } ${className}`}
    >
      {children}
    </p>
  );
}
