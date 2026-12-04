/**
 * Browser-side pose detection for the form check.
 * MediaPipe Pose Landmarker runs on the user's device: the video never leaves the browser, only the
 * joint coordinates of the chosen frame are sent to the server.
 * Model and WASM are served from /public/mediapipe.
 */
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { getExercise, measure, requiredJoints, JOINT_INDEX } from './exercises';

export interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility: number;
}

let landmarkerPromise: Promise<PoseLandmarker> | null = null;

export function loadLandmarker(): Promise<PoseLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const files = await FilesetResolver.forVisionTasks('/mediapipe');
      const make = (delegate: 'GPU' | 'CPU') =>
        PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: '/mediapipe/pose_landmarker_full.task', delegate },
          runningMode: 'IMAGE',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
        });
      try {
        return await make('GPU');
      } catch {
        return await make('CPU');
      }
    })().catch((err) => {
      landmarkerPromise = null;
      throw err;
    });
  }
  return landmarkerPromise;
}

/** Landmarks for whatever frame the video is currently showing, or null if no person was found. */
export async function detectFrame(video: HTMLVideoElement): Promise<Landmark[] | null> {
  const landmarker = await loadLandmarker();
  const result = landmarker.detect(video);
  const pose = result.landmarks?.[0];
  if (!pose) return null;
  return pose.map((p) => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility ?? 0 }));
}

export function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      video.removeEventListener('seeked', done);
      resolve();
    };
    video.addEventListener('seeked', done);
    video.currentTime = Math.min(Math.max(0, time), Math.max(0, video.duration - 0.01));
  });
}

// MediaPipe landmark indices
export const LM = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

const AVG = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

const SIDE_JOINTS = {
  left: [LM.LEFT_SHOULDER, LM.LEFT_ELBOW, LM.LEFT_WRIST, LM.LEFT_HIP, LM.LEFT_KNEE, LM.LEFT_ANKLE],
  right: [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST, LM.RIGHT_HIP, LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
};

/** Which side of the body faces the camera, judged by how confidently each side was seen. */
export function visibleSide(lm: Landmark[]): 'left' | 'right' {
  const l = AVG(SIDE_JOINTS.left.map((i) => lm[i]?.visibility ?? 0));
  const r = AVG(SIDE_JOINTS.right.map((i) => lm[i]?.visibility ?? 0));
  return l >= r ? 'left' : 'right';
}

/**
 * The server reads the left side for several checks. If the right side faces the camera, swap
 * left and right so the server reads the side that was actually seen.
 */
export function orientForServer(lm: Landmark[]): Landmark[] {
  if (visibleSide(lm) === 'left') return lm;
  const out = lm.slice();
  const pairs = [
    [1, 4], [2, 5], [3, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16],
    [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32],
  ];
  for (const [a, b] of pairs) {
    out[a] = lm[b];
    out[b] = lm[a];
  }
  return out;
}

export interface Quality {
  /** Stops the check: the joints we need were not seen */
  blocking: string | null;
  /** Check ran, but the numbers may be off */
  warnings: string[];
}

export function assessQuality(lm: Landmark[], exercise: string): Quality {
  const warnings: string[] = [];
  const oriented = orientForServer(lm);
  const ex = getExercise(exercise);
  const needed = ex ? requiredJoints(ex).map((j) => JOINT_INDEX[j]) : [];
  const weak = needed.filter((i) => (oriented[i]?.visibility ?? 0) < 0.5);
  if (weak.length > 0) {
    return {
      blocking:
        'We could not see your whole body clearly. Film from the side with your head to your feet in frame and good light, then try again.',
      warnings,
    };
  }

  // Front-on footage: shoulders far apart in the image relative to the torso
  const sh = Math.abs(lm[LM.LEFT_SHOULDER].x - lm[LM.RIGHT_SHOULDER].x);
  const torso = Math.hypot(
    (lm[LM.LEFT_SHOULDER].x + lm[LM.RIGHT_SHOULDER].x) / 2 - (lm[LM.LEFT_HIP].x + lm[LM.RIGHT_HIP].x) / 2,
    (lm[LM.LEFT_SHOULDER].y + lm[LM.RIGHT_SHOULDER].y) / 2 - (lm[LM.LEFT_HIP].y + lm[LM.RIGHT_HIP].y) / 2
  );
  if (torso > 0 && sh / torso > 0.55) {
    warnings.push('This looks like a front-on view. Joint angles are only reliable when filmed from the side.');
  }

  const farSide = visibleSide(lm) === 'left' ? SIDE_JOINTS.right : SIDE_JOINTS.left;
  if (AVG(farSide.map((i) => lm[i]?.visibility ?? 0)) < 0.3) {
    warnings.push('The far side of your body is hidden, so its joints are estimated. We read the side facing the camera.');
  }

  const inFrame = lm.slice(11, 29).some((p) => p.x < 0.02 || p.x > 0.98 || p.y < 0.02 || p.y > 0.98);
  if (inFrame) warnings.push('Part of your body is at the edge of the frame, which can throw angles off.');

  return { blocking: null, warnings };
}

/** Scale x by the frame's aspect ratio so angles are measured on true geometry. */
export function toTrueScale(lm: Landmark[], aspect: number): Landmark[] {
  return lm.map((p) => ({ ...p, x: p.x * aspect }));
}

/** A rep must move the key joint at least this many degrees across the clip */
const MIN_MOTION_DEG = 25;
/** A hold must keep the key joint within this many degrees across the clip */
const MAX_HOLD_DRIFT_DEG = 30;

export interface KeyFrame {
  time: number;
  /** Whether the clip shows the exercise: reps that move enough, or a hold that stays steady */
  detected: boolean;
}

/**
 * Find the time of the frame to check: the extreme of the exercise's key measure (for example the
 * smallest knee angle for a squat), or the middle of the clip for holds.
 *
 * Coarse then fine: sample the clip sparsely to see where the reps are, then look closely only
 * around the two best candidates. That is about 30 pose reads for any clip length.
 */
export async function findKeyFrame(
  video: HTMLVideoElement,
  exerciseId: string,
  onProgress: (fraction: number) => void,
  shouldStop: () => boolean
): Promise<KeyFrame | null> {
  const ex = getExercise(exerciseId);
  if (!ex) return null;
  const duration = Math.min(video.duration, 30);
  if (!isFinite(duration) || duration <= 0) return null;
  const aspect0 = (video.videoWidth || 1) / (video.videoHeight || 1);

  // Holds: the key joint should stay put. Walking or moving around is not a hold.
  if (ex.hold || !ex.pick) {
    const holdMetric = ex.metrics.find((m) => m.critical) ?? ex.metrics[0];
    const values: number[] = [];
    const N = 6;
    for (let i = 0; i < N; i++) {
      if (shouldStop()) return null;
      await seekTo(video, ((i + 0.5) / N) * duration);
      const lm = await detectFrame(video);
      onProgress((i + 1) / N);
      const v = lm ? measure(holdMetric, toTrueScale(orientForServer(lm), aspect0)) : null;
      if (v !== null) values.push(v);
    }
    if (values.length === 0) return null;
    const drift = Math.max(...values) - Math.min(...values);
    return { time: duration / 2, detected: drift <= MAX_HOLD_DRIFT_DEG };
  }

  const metric = ex.metrics.find((m) => m.id === ex.pick!.metric);
  if (!metric) return null;
  const dir = ex.pick.dir;
  const better = (a: number, b: number) => (dir === 'min' ? a < b : a > b);
  const aspect = (video.videoWidth || 1) / (video.videoHeight || 1);

  const coarseCount = Math.min(24, Math.max(12, Math.round(duration * 2)));
  const FINE_PER_WINDOW = 8;
  const total = coarseCount + 2 * FINE_PER_WINDOW;
  let done = 0;

  const sample = async (t: number): Promise<number | null> => {
    await seekTo(video, t);
    const lm = await detectFrame(video);
    done += 1;
    onProgress(Math.min(1, done / total));
    return lm ? measure(metric, toTrueScale(orientForServer(lm), aspect)) : null;
  };

  // Coarse pass
  const coarseStep = duration / coarseCount;
  const coarse: { t: number; v: number }[] = [];
  for (let i = 0; i < coarseCount; i++) {
    if (shouldStop()) return null;
    const t = i * coarseStep;
    const v = await sample(t);
    if (v !== null) coarse.push({ t, v });
  }
  if (coarse.length === 0) return null;

  // Two best candidates that are not neighbours of each other
  const ranked = coarse.slice().sort((a, b) => (better(a.v, b.v) ? -1 : 1));
  const picks = [ranked[0]];
  const second = ranked.find((c) => Math.abs(c.t - ranked[0].t) > 1.5 * coarseStep);
  if (second) picks.push(second);

  // Fine pass around each candidate
  let best = ranked[0];
  const fineStep = (2 * coarseStep) / FINE_PER_WINDOW;
  for (const c of picks) {
    for (let k = 0; k < FINE_PER_WINDOW; k++) {
      if (shouldStop()) return null;
      const t = Math.min(duration, Math.max(0, c.t - coarseStep + k * fineStep));
      const v = await sample(t);
      if (v !== null && better(v, best.v)) best = { t, v };
    }
  }
  const values = coarse.map((c) => c.v);
  const motion = Math.max(...values) - Math.min(...values);
  return { time: best.t, detected: motion >= MIN_MOTION_DEG };
}
