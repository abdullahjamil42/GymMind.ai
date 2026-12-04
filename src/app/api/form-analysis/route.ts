import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import { connectToDatabase } from '@/lib/db/connection';
import { generateLLMResponse } from '@/lib/ai/llm-client';
import { EXERCISES, evaluate, getExercise, score, type Exercise, type Reading } from '@/lib/pose/exercises';

// Self-hosted models answer slowly; allow the function to wait
export const maxDuration = 60;

// ==========================================
// Types
// ==========================================

interface FormIssue {
  severity: 'low' | 'medium' | 'high';
  issue: string;
  suggestion: string;
  affectedJoint?: string;
}

// ==========================================
// Prompt
// ==========================================

function buildPrompt(ex: Exercise, readings: Reading[]): string {
  return `You are an expert personal trainer and biomechanics specialist reviewing one frame of a ${ex.name.toLowerCase()}, taken at ${ex.moment}.

MEASURED FROM A SINGLE 2D FRAME (estimates, can be off by 5 to 10 degrees):
${readings.map((r) => `- ${r.name}: ${r.angle.toFixed(0)}° (ideal ${r.idealMin}°-${r.idealMax}°) - ${r.status.toUpperCase()}`).join('\n')}

Reply with JSON only, no markdown:
{
  "summary": "One sentence overall assessment",
  "tips": ["3-4 short, specific cues for the next set"],
  "safetyWarning": "A safety concern, or null"
}

Use only the measurements above. Do not invent things you cannot see, such as bar path, load or foot position.`;
}

// ==========================================
// Issues
// ==========================================

function buildIssues(readings: Reading[]): FormIssue[] {
  return readings
    .filter((r) => r.status !== 'good')
    .map((r) => ({
      severity: r.status === 'error' ? ('high' as const) : ('medium' as const),
      issue:
        r.status === 'error'
          ? `${r.name} is well outside the ideal range (${Math.round(r.angle)}°)`
          : `${r.name} is slightly outside the ideal range (${Math.round(r.angle)}°)`,
      suggestion:
        r.advice ||
        `Aim for ${r.idealMin}° to ${r.idealMax}° (you are at ${Math.round(r.angle)}°).`,
      affectedJoint: r.name,
    }));
}

function defaultFeedback(value: number): string {
  if (value >= 90) return 'Excellent form. Keep it up.';
  if (value >= 75) return 'Good form with a few small things to tidy up.';
  if (value >= 60) return 'Decent form. Focus on the main corrections below.';
  return 'Form needs work. Start with the corrections below.';
}

// ==========================================
// POST - score one frame from its joint positions
// ==========================================

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { exerciseType, keypoints } = await request.json();
    if (!exerciseType || !Array.isArray(keypoints)) {
      return NextResponse.json({ error: 'Missing required fields: exerciseType and keypoints' }, { status: 400 });
    }

    const ex = getExercise(String(exerciseType));
    if (!ex) {
      return NextResponse.json(
        { error: `Exercise '${exerciseType}' is not supported. Supported: ${EXERCISES.map((e) => e.id).join(', ')}` },
        { status: 400 }
      );
    }

    const readings = evaluate(ex, keypoints);
    if (readings.length === 0) {
      return NextResponse.json({ error: 'The joints needed for this exercise were not visible.' }, { status: 422 });
    }

    const overallScore = score(readings);
    const issues = buildIssues(readings);

    let ai: { summary?: string; tips?: string[]; safetyWarning?: string | null } | null = null;
    try {
      const response = await generateLLMResponse([{ role: 'system', content: buildPrompt(ex, readings) }], {
        maxTokens: 400,
        temperature: 0.4,
      });
      const clean = response.content.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
      ai = JSON.parse(clean);
    } catch (err) {
      console.error('AI feedback generation failed:', err);
    }

    return NextResponse.json({
      success: true,
      analysis: {
        exerciseType: ex.id,
        overallScore,
        jointAngles: readings.map((r) => ({
          name: r.name,
          angle: r.angle,
          idealMin: r.idealMin,
          idealMax: r.idealMax,
          status: r.status,
        })),
        issues,
        feedback: ai?.summary || defaultFeedback(overallScore),
        tips: Array.isArray(ai?.tips) && ai!.tips!.length ? ai!.tips : ex.cues,
      },
      aiInsights: ai,
    });
  } catch (error: any) {
    console.error('Form analysis error:', error);
    return NextResponse.json({ error: error.message || 'Failed to analyze form' }, { status: 500 });
  }
}

// ==========================================
// GET - supported exercises
// ==========================================

export async function GET() {
  return NextResponse.json({
    success: true,
    supportedExercises: EXERCISES.map((e) => ({ id: e.id, name: e.name, group: e.group, description: e.summary })),
  });
}
