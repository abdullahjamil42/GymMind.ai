'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Info } from 'lucide-react';
import Logo from '@/components/Logo';

type FitnessGoal = 'lose-weight' | 'build-muscle' | 'gain-strength' | 'improve-endurance' | 'maintain-fitness' | 'general-health';
type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
type TrainingLocation = 'gym' | 'home' | 'both';
type Gender = 'male' | 'female' | 'other' | 'prefer-not-to-say';

const STEP_NAMES = ['About you', 'Goal', 'Schedule', 'Health'];

const DAYS_OF_WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form data
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '' as Gender,
    height: '',
    weight: '',
    fitnessGoal: '' as FitnessGoal,
    experienceLevel: '' as ExperienceLevel,
    trainingLocation: '' as TrainingLocation,
    availableDays: [] as string[],
    injuries: '',
    medicalConditions: '',
  });

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleDay = (day: string) => {
    setFormData(prev => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter(d => d !== day)
        : [...prev.availableDays, day],
    }));
  };

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/user/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          injuries: formData.injuries.split(',').map(i => i.trim()).filter(Boolean),
          medicalConditions: formData.medicalConditions.split(',').map(m => m.trim()).filter(Boolean),
          height: parseFloat(formData.height),
          weight: parseFloat(formData.weight),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save onboarding data');
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  const chip = (selected: boolean) =>
    `rounded-[10px] border text-sm transition-colors duration-150 ease-out ${
      selected
        ? 'border-primary-500/60 bg-gray-700 text-gray-100'
        : 'border-white/[0.08] bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-gray-100'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-gray-900 px-6 lg:px-8">
      <header className="flex h-16 items-center">
        <Logo href="/" />
      </header>

      <main className="mx-auto w-full max-w-[560px] flex-1 py-12">
        {/* Step indicator */}
        <div className="mb-10">
          <div className="flex items-baseline justify-between">
            <span className="text-meta">Step {step} of 4</span>
            <span className="text-meta">{STEP_NAMES[step - 1]}</span>
          </div>
          <div className="mt-3 h-0.5 w-full overflow-hidden rounded-full bg-gray-700">
            <div
              className="h-full bg-primary-500 transition-[width] duration-300 ease-out"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        <h1 className="page-title">Set up your training profile</h1>
        <p className="mt-2 text-sm text-gray-300">
          Your coach uses this to build the first plan and set targets
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-3.5 py-3 text-sm text-[#ff9592]"
          >
            {error}
          </div>
        )}

        <div className="mt-10">
          {/* Step 1: Personal Info */}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-lg font-medium text-gray-100">About you</h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-base">First name</label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => updateField('firstName', e.target.value)}
                    className="input-base"
                    placeholder="Alex"
                  />
                </div>
                <div>
                  <label className="label-base">Last name</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => updateField('lastName', e.target.value)}
                    className="input-base"
                    placeholder="Rivera"
                  />
                </div>
              </div>

              <div>
                <label className="label-base">Date of birth</label>
                <input
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={formData.dateOfBirth}
                  onChange={(e) => updateField('dateOfBirth', e.target.value)}
                  className="input-base [color-scheme:dark]"
                />
              </div>

              <div>
                <label className="label-base">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => updateField('gender', e.target.value)}
                  className="input-base"
                >
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-base">
                    Height <span className="font-mono text-xs font-normal text-gray-400">cm</span>
                  </label>
                  <input
                    type="number"
                    value={formData.height}
                    onChange={(e) => updateField('height', e.target.value)}
                    className="input-base font-mono tabular-nums"
                    placeholder="175"
                  />
                </div>
                <div>
                  <label className="label-base">
                    Weight <span className="font-mono text-xs font-normal text-gray-400">kg</span>
                  </label>
                  <input
                    type="number"
                    value={formData.weight}
                    onChange={(e) => updateField('weight', e.target.value)}
                    className="input-base font-mono tabular-nums"
                    placeholder="70"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Fitness Goals */}
          {step === 2 && (
            <div className="space-y-8">
              <h2 className="text-lg font-medium text-gray-100">Goal</h2>

              <div>
                <label className="label-base mb-3">Primary goal</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    { value: 'lose-weight', label: 'Lose weight', desc: 'Burn fat and get leaner' },
                    { value: 'build-muscle', label: 'Build muscle', desc: 'Gain size and strength' },
                    { value: 'gain-strength', label: 'Gain strength', desc: 'Lift heavier on the main lifts' },
                    { value: 'improve-endurance', label: 'Improve endurance', desc: 'Build stamina and cardio' },
                    { value: 'maintain-fitness', label: 'Maintain fitness', desc: 'Stay in current shape' },
                    { value: 'general-health', label: 'General health', desc: 'Move well, feel better' },
                  ].map((goal) => (
                    <button
                      type="button"
                      key={goal.value}
                      onClick={() => updateField('fitnessGoal', goal.value)}
                      className={`${chip(formData.fitnessGoal === goal.value)} px-4 py-3 text-left`}
                    >
                      <div className="font-medium text-gray-100">{goal.label}</div>
                      <div className="mt-0.5 text-sm text-gray-400">{goal.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label-base mb-3">Experience</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'beginner', label: 'Beginner' },
                    { value: 'intermediate', label: 'Intermediate' },
                    { value: 'advanced', label: 'Advanced' },
                  ].map((level) => (
                    <button
                      type="button"
                      key={level.value}
                      onClick={() => updateField('experienceLevel', level.value)}
                      className={`${chip(formData.experienceLevel === level.value)} h-11 px-3`}
                    >
                      {level.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Training Preferences */}
          {step === 3 && (
            <div className="space-y-8">
              <h2 className="text-lg font-medium text-gray-100">Schedule</h2>

              <div>
                <label className="label-base mb-3">Where you train</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'gym', label: 'Gym' },
                    { value: 'home', label: 'Home' },
                    { value: 'both', label: 'Both' },
                  ].map((location) => (
                    <button
                      type="button"
                      key={location.value}
                      onClick={() => updateField('trainingLocation', location.value)}
                      className={`${chip(formData.trainingLocation === location.value)} h-11 px-3`}
                    >
                      {location.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-baseline justify-between">
                  <label className="label-base mb-0">Training days</label>
                  <span className="text-meta">{formData.availableDays.length} / 7</span>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {DAYS_OF_WEEK.map((day) => (
                    <button
                      type="button"
                      key={day}
                      onClick={() => toggleDay(day)}
                      className={`${chip(formData.availableDays.includes(day))} h-11 font-mono text-xs`}
                    >
                      {day.charAt(0).toUpperCase() + day.slice(1, 3)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Health Information */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-medium text-gray-100">Health</h2>

              <div>
                <label className="label-base">
                  Injuries <span className="font-normal text-gray-400">optional, comma separated</span>
                </label>
                <textarea
                  value={formData.injuries}
                  onChange={(e) => updateField('injuries', e.target.value)}
                  className="input-base h-24 resize-none"
                  placeholder="Left knee, lower back"
                />
              </div>

              <div>
                <label className="label-base">
                  Medical conditions <span className="font-normal text-gray-400">optional, comma separated</span>
                </label>
                <textarea
                  value={formData.medicalConditions}
                  onChange={(e) => updateField('medicalConditions', e.target.value)}
                  className="input-base h-24 resize-none"
                  placeholder="Asthma, diabetes"
                />
              </div>

              <div className="flex gap-3 rounded-xl border border-white/[0.08] bg-gray-800 p-4">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" strokeWidth={1.5} />
                <p className="text-sm text-gray-300">
                  Your plan avoids movements that load what you list here. It is not medical advice, so check
                  with a doctor before starting a new program.
                </p>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="mt-10 flex items-center justify-between border-t border-white/[0.08] pt-6">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1}
              className="btn-ghost"
            >
              Back
            </button>

            {step < 4 ? (
              <button type="button" onClick={handleNext} className="btn-primary">
                Continue
              </button>
            ) : (
              <button type="button" onClick={handleSubmit} disabled={loading} className="btn-primary">
                {loading ? 'Saving…' : 'Build my plan'}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
