/**
 * Exercise registry for the form check.
 *
 * Every exercise is data: which joints to measure, the ideal range for each, which moment of the
 * rep to check and the cues to coach. The browser uses it to find the right frame and the server
 * uses it to score. To add an exercise, add an entry to EXERCISES; nothing else needs to change.
 *
 * All measures are read from the side of the body facing the camera. The browser swaps left and
 * right before measuring so that side is always the left one (see orientForServer).
 */

export type JointName = 'ear' | 'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle';

/** MediaPipe landmark index of each joint on the left side. */
export const JOINT_INDEX: Record<JointName, number> = {
  ear: 7,
  shoulder: 11,
  elbow: 13,
  wrist: 15,
  hip: 23,
  knee: 25,
  ankle: 27,
};

interface MetricBase {
  id: string;
  label: string;
  min: number;
  max: number;
  /** Counts double in the score */
  critical?: boolean;
  /** Advice when the value is below / above the range */
  low?: string;
  high?: string;
}

/** Interior angle at joint b between a and c. 180 is a straight line. */
export interface AngleMetric extends MetricBase {
  kind: 'angle';
  a: JointName;
  b: JointName;
  c: JointName;
}

/** How far the line from one joint to another leans from vertical. 0 is plumb, 90 is flat. */
export interface LeanMetric extends MetricBase {
  kind: 'lean';
  from: JointName;
  to: JointName;
}

export type Metric = AngleMetric | LeanMetric;

export type Group = 'Legs' | 'Hips' | 'Push' | 'Pull' | 'Core';

export interface Exercise {
  id: string;
  name: string;
  group: Group;
  /** One line shown in the picker */
  summary: string;
  /** Static holds are checked in the middle of the clip instead of at a rep extreme */
  hold?: boolean;
  /** Which moment of the rep is checked, as a phrase: "the bottom of the squat" */
  moment: string;
  /** The frame to check is where this metric is lowest or highest */
  pick?: { metric: string; dir: 'min' | 'max' };
  metrics: Metric[];
  cues: string[];
  /** Exercise-specific filming advice */
  filming: string;
  /** Bundled demo clip so people can try the check without filming */
  sample?: { src: string; credit: string; url: string };
}

const mixkit = (file: string, slug: string) => ({
  src: `/samples/${file}.mp4`,
  credit: 'Mixkit',
  url: `https://mixkit.co/free-stock-video/${slug}/`,
});

export const GROUPS: Group[] = ['Legs', 'Hips', 'Push', 'Pull', 'Core'];

export const EXERCISES: Exercise[] = [
  // ---------- Legs ----------
  {
    id: 'squat',
    name: 'Squat',
    group: 'Legs',
    summary: 'Depth, hip angle and torso lean',
    moment: 'the bottom of the squat',
    pick: { metric: 'knee', dir: 'min' },
    metrics: [
      { id: 'knee', kind: 'angle', a: 'hip', b: 'knee', c: 'ankle', label: 'Knee bend', min: 35, max: 100, critical: true,
        low: 'Your knees are bending a lot. Deep squats are fine if you stay controlled and your heels stay down.',
        high: 'You are not reaching parallel. Sit lower until your hips are level with your knees, as far as your mobility allows.' },
      { id: 'hip', kind: 'angle', a: 'shoulder', b: 'hip', c: 'knee', label: 'Hip angle', min: 25, max: 95,
        high: 'Your hips are staying high. Push them back and down together.' },
      { id: 'torso', kind: 'lean', from: 'hip', to: 'shoulder', label: 'Torso lean', min: 15, max: 60,
        low: 'You are very upright. That suits a high-bar squat, but check that your heels stay down.',
        high: 'Your chest is folding forward. Keep your chest up and brace your core.' },
    ],
    cues: ['Chest up and core braced', 'Knees track over your toes', 'Sit down between your hips, not back', 'Drive through your whole foot to stand'],
    filming: 'Film from the side at hip height, so your hips and knees are clear.',
    sample: mixkit('squat', 'man-doing-squats-at-home-21273'),
  },
  {
    id: 'lunge',
    name: 'Lunge',
    group: 'Legs',
    summary: 'Knee bend, upright torso, shin angle',
    moment: 'the bottom of the lunge',
    pick: { metric: 'knee', dir: 'min' },
    metrics: [
      { id: 'knee', kind: 'angle', a: 'hip', b: 'knee', c: 'ankle', label: 'Knee bend', min: 70, max: 100, critical: true,
        low: 'You are sinking very deep. Keep the back knee just above the floor and stay controlled.',
        high: 'You are not going deep enough. Lower until both knees reach about 90 degrees.' },
      { id: 'torso', kind: 'lean', from: 'hip', to: 'shoulder', label: 'Torso lean', min: 0, max: 20, critical: true,
        high: 'You are leaning forward. Stay tall with your chest up.' },
      { id: 'shin', kind: 'lean', from: 'ankle', to: 'knee', label: 'Shin angle', min: 0, max: 25,
        high: 'Your knee is travelling far past your toes. Take a longer step.' },
    ],
    cues: ['Take a long enough step', 'Stay tall through the torso', 'Both knees bend to about 90 degrees', 'Push through the front heel'],
    filming: 'Film from the side so the whole step is in frame. The leg nearest the camera is the one measured.',
    sample: mixkit('lunge', 'man-in-brightly-coloured-workout-clothes-doing-lunges-45960'),
  },
  {
    id: 'wall-sit',
    name: 'Wall sit',
    group: 'Legs',
    summary: 'Hold: knee angle and back against the wall',
    hold: true,
    moment: 'the middle of the hold',
    metrics: [
      { id: 'knee', kind: 'angle', a: 'hip', b: 'knee', c: 'ankle', label: 'Knee bend', min: 80, max: 100, critical: true,
        low: 'You are sitting very low. Slide up a little to reduce knee load.',
        high: 'You are sitting too high. Slide down until your thighs are level with the floor.' },
      { id: 'hip', kind: 'angle', a: 'shoulder', b: 'hip', c: 'knee', label: 'Hip angle', min: 80, max: 100 },
      { id: 'back', kind: 'lean', from: 'hip', to: 'shoulder', label: 'Back against wall', min: 0, max: 10,
        high: 'Your back is leaving the wall. Press your whole back flat against it.' },
    ],
    cues: ['Thighs level with the floor', 'Knees over your ankles', 'Back flat on the wall', 'Breathe steadily'],
    filming: 'Film from the side with the wall behind you.',
  },

  // ---------- Hips ----------
  {
    id: 'deadlift',
    name: 'Deadlift',
    group: 'Hips',
    summary: 'Setup position: hips, knees, flat back',
    moment: 'the bottom position',
    pick: { metric: 'hip', dir: 'min' },
    metrics: [
      { id: 'back', kind: 'angle', a: 'ear', b: 'shoulder', c: 'hip', label: 'Back and neck line', min: 150, max: 180, critical: true,
        low: 'Your upper back is rounding. Pull your chest up and keep your neck in line with your spine.' },
      { id: 'hip', kind: 'angle', a: 'shoulder', b: 'hip', c: 'knee', label: 'Hip angle', min: 45, max: 100,
        low: 'Your hips are very low, which turns it into a squat. Raise them until your back is angled.',
        high: 'Your hips are too high at the start. Drop them so your legs can drive the bar.' },
      { id: 'knee', kind: 'angle', a: 'hip', b: 'knee', c: 'ankle', label: 'Knee bend', min: 100, max: 150,
        low: 'Your knees are too bent. Push your hips back more.',
        high: 'Your legs are too straight. Bend your knees so you can push the floor away.' },
    ],
    cues: ['Bar over mid-foot', 'Chest up, spine neutral', 'Push the floor away, then hinge', 'Lock out with your glutes'],
    filming: 'Film from the side. The bar must not hide your hips.',
    sample: mixkit('deadlift', 'woman-practicing-a-deadlift-in-a-home-gym-49436'),
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian deadlift',
    group: 'Hips',
    summary: 'Hip hinge with soft knees and a flat back',
    moment: 'the bottom of the hinge',
    pick: { metric: 'hip', dir: 'min' },
    metrics: [
      { id: 'back', kind: 'angle', a: 'ear', b: 'shoulder', c: 'hip', label: 'Back and neck line', min: 150, max: 180, critical: true,
        low: 'Your back is rounding. Stop the lowering earlier and keep your chest proud.' },
      { id: 'knee', kind: 'angle', a: 'hip', b: 'knee', c: 'ankle', label: 'Knee bend', min: 145, max: 175, critical: true,
        low: 'You are bending your knees too much. Keep them soft and push your hips back instead.',
        high: 'Your knees are locked. Keep a slight bend.' },
      { id: 'hip', kind: 'angle', a: 'shoulder', b: 'hip', c: 'knee', label: 'Hip hinge', min: 60, max: 115,
        low: 'You are going lower than your hamstrings allow. Stop when your back would round.',
        high: 'Hinge further back until you feel your hamstrings stretch.' },
    ],
    cues: ['Soft knees, hips travel back', 'Bar stays close to your legs', 'Flat back the whole way', 'Squeeze your glutes to stand'],
    filming: 'Film from the side so your hips, knees and back are all visible.',
  },
  {
    id: 'glute-bridge',
    name: 'Glute bridge',
    group: 'Hips',
    summary: 'Top position: full hip extension',
    moment: 'the top of the bridge',
    pick: { metric: 'hip', dir: 'max' },
    metrics: [
      { id: 'hip', kind: 'angle', a: 'shoulder', b: 'hip', c: 'knee', label: 'Hip extension', min: 160, max: 185, critical: true,
        low: 'Your hips are not fully up. Drive through your heels and squeeze your glutes at the top.' },
      { id: 'knee', kind: 'angle', a: 'hip', b: 'knee', c: 'ankle', label: 'Knee bend', min: 80, max: 110,
        low: 'Your feet are too far from your hips. Bring them closer.',
        high: 'Your feet are too close. Move them a little further away.' },
    ],
    cues: ['Heels close to your hips', 'Drive through your heels', 'Squeeze your glutes at the top', 'Ribs down, do not arch your lower back'],
    filming: 'Film from the side with your whole body on the floor in frame.',
  },

  // ---------- Push ----------
  {
    id: 'pushup',
    name: 'Push-up',
    group: 'Push',
    summary: 'Elbow depth, straight body line, neck',
    moment: 'the bottom of the push-up',
    pick: { metric: 'elbow', dir: 'min' },
    metrics: [
      { id: 'elbow', kind: 'angle', a: 'shoulder', b: 'elbow', c: 'wrist', label: 'Elbow bend', min: 60, max: 100, critical: true,
        low: 'You are dropping very deep. Stop when your chest is just above the floor.',
        high: 'You are not going low enough. Lower until your elbows reach about 90 degrees.' },
      { id: 'line', kind: 'angle', a: 'shoulder', b: 'hip', c: 'ankle', label: 'Body line', min: 160, max: 180, critical: true,
        low: 'Your hips are sagging or piking. Squeeze your glutes and brace your core so your body stays one straight line.' },
      { id: 'neck', kind: 'angle', a: 'ear', b: 'shoulder', c: 'hip', label: 'Neck position', min: 150, max: 180,
        low: 'Your head is dropping or craning. Look at a spot on the floor just ahead of your hands.' },
    ],
    cues: ['Body in one straight line', 'Elbows about 45 degrees from your sides', 'Chest nearly touches the floor', 'Push the floor away'],
    filming: 'Film from the side at floor level, with your whole body from head to heels in frame.',
    sample: mixkit('pushup', 'woman-doing-push-ups-in-the-park-11544'),
  },
  {
    id: 'bench-press',
    name: 'Bench press',
    group: 'Push',
    summary: 'Bottom position: elbows and forearm angle',
    moment: 'the bar at your chest',
    pick: { metric: 'elbow', dir: 'min' },
    metrics: [
      { id: 'elbow', kind: 'angle', a: 'shoulder', b: 'elbow', c: 'wrist', label: 'Elbow bend', min: 60, max: 100, critical: true,
        low: 'You are lowering very deep. Stop at your chest to protect your shoulders.',
        high: 'You are not lowering far enough. Bring the bar down to your chest.' },
      { id: 'forearm', kind: 'lean', from: 'elbow', to: 'wrist', label: 'Forearm angle', min: 0, max: 15, critical: true,
        high: 'Your forearm is not vertical. Adjust your grip width so your wrist stacks over your elbow.' },
      { id: 'shoulder', kind: 'angle', a: 'hip', b: 'shoulder', c: 'elbow', label: 'Elbow tuck', min: 40, max: 85,
        high: 'Your elbows are flaring wide. Tuck them to about 45 to 75 degrees from your body.' },
    ],
    cues: ['Wrists stacked over elbows', 'Tuck elbows about 45 to 75 degrees', 'Touch your chest under control', 'Keep shoulder blades pinned back'],
    filming: 'Film from the side at bench height. A spotter or rack must not block your arms.',
  },
  {
    id: 'overhead-press',
    name: 'Overhead press',
    group: 'Push',
    summary: 'Lockout: arm overhead, no back lean',
    moment: 'the lockout',
    pick: { metric: 'elbow', dir: 'max' },
    metrics: [
      { id: 'elbow', kind: 'angle', a: 'shoulder', b: 'elbow', c: 'wrist', label: 'Elbow lockout', min: 160, max: 180, critical: true,
        low: 'You are not locking out. Press until your arms are fully straight overhead.' },
      { id: 'arm', kind: 'angle', a: 'hip', b: 'shoulder', c: 'elbow', label: 'Arm overhead', min: 155, max: 180, critical: true,
        low: 'Your arm is ahead of your body. Push your head through and stack the bar over your shoulders and hips.' },
      { id: 'lean', kind: 'lean', from: 'hip', to: 'shoulder', label: 'Torso lean', min: 0, max: 10,
        high: 'You are leaning back. Squeeze your glutes and brace your core to keep your ribs down.' },
    ],
    cues: ['Squeeze glutes and brace', 'Bar over mid-foot at lockout', 'Push your head through', 'Ribs down, do not lean back'],
    filming: 'Film from the side with room above your head.',
  },

  // ---------- Pull ----------
  {
    id: 'bicep-curl',
    name: 'Bicep curl',
    group: 'Pull',
    summary: 'Top position: elbows pinned, no swinging',
    moment: 'the top of the curl',
    pick: { metric: 'elbow', dir: 'min' },
    metrics: [
      { id: 'elbow', kind: 'angle', a: 'shoulder', b: 'elbow', c: 'wrist', label: 'Elbow bend', min: 25, max: 60, critical: true,
        high: 'Curl higher so your forearm gets close to your shoulder.' },
      { id: 'upper', kind: 'angle', a: 'hip', b: 'shoulder', c: 'elbow', label: 'Elbow position', min: 0, max: 25, critical: true,
        high: 'Your elbow is drifting forward. Pin it to your side so your biceps do the work.' },
      { id: 'lean', kind: 'lean', from: 'hip', to: 'shoulder', label: 'Torso lean', min: 0, max: 10,
        high: 'You are swinging your body. Lower the weight and keep your torso still.' },
    ],
    cues: ['Elbows pinned to your sides', 'No swinging', 'Squeeze at the top', 'Lower for two seconds'],
    filming: 'Film from the side. The arm nearest the camera is measured.',
    sample: mixkit('bicep-curl', 'athletic-man-doing-reps-with-a-large-dumbbell-40788'),
  },
  {
    id: 'bent-over-row',
    name: 'Bent-over row',
    group: 'Pull',
    summary: 'Top position: hinge angle and flat back',
    moment: 'the top of the row',
    pick: { metric: 'elbow', dir: 'min' },
    metrics: [
      { id: 'elbow', kind: 'angle', a: 'shoulder', b: 'elbow', c: 'wrist', label: 'Elbow bend', min: 60, max: 100, critical: true,
        high: 'Pull further. Drive your elbow back toward your hip.' },
      { id: 'torso', kind: 'lean', from: 'hip', to: 'shoulder', label: 'Torso angle', min: 40, max: 75, critical: true,
        low: 'You are standing up as you pull. Hold your hinge and keep your torso still.',
        high: 'You are too horizontal. Raise your chest slightly.' },
      { id: 'back', kind: 'angle', a: 'ear', b: 'shoulder', c: 'hip', label: 'Back and neck line', min: 150, max: 180,
        low: 'Your back is rounding. Brace your core and look at the floor a little ahead of you.' },
    ],
    cues: ['Hinge and hold the angle', 'Pull to your hip, not your chest', 'Flat back, neutral neck', 'Squeeze your shoulder blades'],
    filming: 'Film from the side so your whole back is visible.',
  },

  // ---------- Core ----------
  {
    id: 'plank',
    name: 'Plank',
    group: 'Core',
    summary: 'Hold: straight body line and stacked shoulders',
    hold: true,
    moment: 'the middle of the hold',
    metrics: [
      { id: 'line', kind: 'angle', a: 'shoulder', b: 'hip', c: 'ankle', label: 'Body line', min: 165, max: 180, critical: true,
        low: 'Your hips are sagging or piking. Squeeze your glutes and brace your core so your body is one straight line.' },
      { id: 'arm', kind: 'lean', from: 'shoulder', to: 'elbow', label: 'Shoulders over elbows', min: 0, max: 15,
        high: 'Your shoulders are not stacked over your elbows or wrists. Move them directly above.' },
      { id: 'neck', kind: 'angle', a: 'ear', b: 'shoulder', c: 'hip', label: 'Neck position', min: 150, max: 180,
        low: 'Your head is dropping or craning. Look at the floor just beyond your hands.' },
    ],
    cues: ['Straight line from head to heels', 'Shoulders over elbows', 'Squeeze glutes and quads', 'Breathe steadily'],
    filming: 'Film from the side at floor level, with your whole body in frame.',
    sample: mixkit('plank', 'man-doing-plank-exercise-in-his-living-room-36813'),
  },
  {
    id: 'situp',
    name: 'Sit-up',
    group: 'Core',
    summary: 'Top position: hip curl and knee angle',
    moment: 'the top of the sit-up',
    pick: { metric: 'hip', dir: 'min' },
    metrics: [
      { id: 'hip', kind: 'angle', a: 'shoulder', b: 'hip', c: 'knee', label: 'Hip curl', min: 30, max: 85, critical: true,
        high: 'You are not coming up far enough. Curl your chest toward your knees.' },
      { id: 'knee', kind: 'angle', a: 'hip', b: 'knee', c: 'ankle', label: 'Knee bend', min: 70, max: 115,
        low: 'Your knees are pulled in too tight. Move your feet a little further away.',
        high: 'Your legs are too straight. Bend your knees to about 90 degrees.' },
      { id: 'neck', kind: 'angle', a: 'ear', b: 'shoulder', c: 'hip', label: 'Neck position', min: 135, max: 180,
        low: 'You are pulling your head forward. Keep your neck long and lead with your chest.' },
    ],
    cues: ['Curl up, do not yank your neck', 'Feet stay flat', 'Exhale as you come up', 'Lower slowly'],
    filming: 'Film from the side with your whole body in frame.',
    sample: mixkit('situp', 'girl-doing-sit-ups-lying-on-the-floor-4591'),
  },
];

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));

export function getExercise(id: string): Exercise | undefined {
  return BY_ID.get(id);
}

/** Joints a metric reads */
export function metricJoints(m: Metric): JointName[] {
  return m.kind === 'angle' ? [m.a, m.b, m.c] : [m.from, m.to];
}

/** Every joint that must be visible to check this exercise */
export function requiredJoints(ex: Exercise): JointName[] {
  return Array.from(new Set(ex.metrics.flatMap(metricJoints)));
}

// ---------- Measuring ----------

export interface Point {
  x: number;
  y: number;
  visibility?: number;
}

const deg = (r: number) => (r * 180) / Math.PI;

/**
 * Measure one metric on landmarks whose x and y use the same scale (x already multiplied by the
 * frame's width/height). Returns null if a needed joint is missing or not clearly seen.
 */
export function measure(m: Metric, lm: Point[], minVisibility = 0.5): number | null {
  const pt = (j: JointName) => {
    const p = lm[JOINT_INDEX[j]];
    if (!p || (p.visibility ?? 1) < minVisibility) return null;
    return p;
  };
  if (m.kind === 'angle') {
    const a = pt(m.a), b = pt(m.b), c = pt(m.c);
    if (!a || !b || !c) return null;
    const ang = Math.abs(deg(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)));
    return ang > 180 ? 360 - ang : ang;
  }
  const from = pt(m.from), to = pt(m.to);
  if (!from || !to) return null;
  return deg(Math.atan2(Math.abs(to.x - from.x), Math.abs(to.y - from.y)));
}

export type Status = 'good' | 'warning' | 'error';

export interface Reading {
  id: string;
  name: string;
  angle: number;
  idealMin: number;
  idealMax: number;
  status: Status;
  critical: boolean;
  /** Degrees outside the ideal range, 0 when inside */
  off: number;
  advice?: string;
}

/** Within this many degrees of the range counts as a warning, further is an error. */
const WARN_DEG = 10;
/** The score for one measure reaches 0 at this many degrees outside its range. */
const ZERO_DEG = 30;

export function evaluate(ex: Exercise, lm: Point[]): Reading[] {
  const out: Reading[] = [];
  for (const m of ex.metrics) {
    const v = measure(m, lm);
    if (v === null) continue;
    const off = v < m.min ? m.min - v : v > m.max ? v - m.max : 0;
    out.push({
      id: m.id,
      name: m.label,
      angle: v,
      idealMin: m.min,
      idealMax: m.max,
      status: off === 0 ? 'good' : off <= WARN_DEG ? 'warning' : 'error',
      critical: !!m.critical,
      off,
      advice: off === 0 ? undefined : v < m.min ? m.low : m.high,
    });
  }
  return out;
}

/** 0 to 100. A measure loses points the further it is outside its range; critical measures count double. */
export function score(readings: Reading[]): number {
  if (readings.length === 0) return 0;
  let total = 0;
  let weight = 0;
  for (const r of readings) {
    const w = r.critical ? 2 : 1;
    total += w * Math.max(0, 100 - (r.off / ZERO_DEG) * 100);
    weight += w;
  }
  return Math.round(total / weight);
}
