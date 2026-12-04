'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
  Upload,
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Loader2,
  Video,
  Dumbbell,
  ScanLine,
  Info
} from 'lucide-react';
import ExercisePicker from '@/components/form-check/ExercisePicker';
import { getExercise, EXERCISES } from '@/lib/pose/exercises';
import {
  assessQuality,
  detectFrame,
  findKeyFrame,
  toTrueScale,
  loadLandmarker,
  orientForServer,
  seekTo,
  type Landmark,
} from '@/lib/pose/detector';

interface JointAngle {
  name: string;
  angle: number;
  idealMin: number;
  idealMax: number;
  status: 'good' | 'warning' | 'error';
}

interface FormIssue {
  severity: 'low' | 'medium' | 'high';
  issue: string;
  suggestion: string;
  affectedJoint?: string;
}

interface AnalysisResult {
  exerciseType: string;
  overallScore: number;
  jointAngles: JointAngle[];
  issues: FormIssue[];
  feedback: string;
  tips: string[];
}

export default function FormCheckPage() {
  const { data: session, status } = useSession();
  const [selectedExercise, setSelectedExercise] = useState<string>('squat');
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [modelState, setModelState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [keypoints, setKeypoints] = useState<Landmark[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [scanProgress, setScanProgress] = useState<number | null>(null);
  // Each check gets a number. Bumping it cancels whatever check is running.
  const runId = useRef(0);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load the pose model once (about 9 MB, served from this site, runs in the browser)
  useEffect(() => {
    let cancelled = false;
    loadLandmarker()
      .then(() => !cancelled && setModelState('ready'))
      .catch(() => !cancelled && setModelState('failed'));
    return () => {
      cancelled = true;
      runId.current += 1;
    };
  }, []);

  // Handle file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setError('Please upload a video file');
      return;
    }

    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    setAnalysisResult(null);
    setError('');
    setKeypoints([]);
    setWarnings([]);
  };

  // Load the bundled demo clip for this exercise so people can try it without filming
  const trySample = () => {
    if (!exercise.sample) return;
    setVideoSrc(exercise.sample.src);
    setAnalysisResult(null);
    setError('');
    setKeypoints([]);
    setWarnings([]);
  };

  // Switching exercise clears the previous result, which belongs to the old lift
  const changeExercise = (id: string) => {
    // Stop a check that is still running for the previous exercise
    runId.current += 1;
    setIsAnalyzing(false);
    setScanProgress(null);
    setSelectedExercise(id);
    setAnalysisResult(null);
    setKeypoints([]);
    setWarnings([]);
    setError('');
  };

  // Toggle video playback
  const togglePlayback = () => {
    if (!videoRef.current) return;
    
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  // Reset everything
  const resetAnalysis = () => {
    setVideoSrc(null);
    setAnalysisResult(null);
    setError('');
    setKeypoints([]);
    setWarnings([]);
    setScanProgress(null);
    runId.current += 1;
    setIsAnalyzing(false);
    setIsPlaying(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Measure the frame currently shown and send its joint positions for analysis
  const checkCurrentFrame = async (id: number) => {
    const video = videoRef.current;
    if (!video) return;

    const landmarks = await detectFrame(video);
    if (id !== runId.current) return;
    if (!landmarks) {
      setKeypoints([]);
      setAnalysisResult(null);
      setWarnings([]);
      throw new Error('No person found in this frame. Film from the side with your whole body in view.');
    }
    setKeypoints(landmarks);

    const quality = assessQuality(landmarks, selectedExercise);
    setWarnings(quality.warnings);
    if (quality.blocking) {
      setAnalysisResult(null);
      throw new Error(quality.blocking);
    }

    const response = await fetch('/api/form-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        exerciseType: selectedExercise,
        // Scale x by the aspect ratio so angles are measured on true geometry
        keypoints: toTrueScale(
          orientForServer(landmarks),
          (videoRef.current?.videoWidth || 1) / (videoRef.current?.videoHeight || 1)
        ),
      }),
    });
    const data = await response.json();
    if (id !== runId.current) return;
    if (!response.ok) throw new Error(data.error || 'Analysis failed');
    setAnalysisResult(data.analysis);
  };

  // Scan the clip, jump to the key moment of the exercise and check it
  const analyzeSet = async () => {
    const video = videoRef.current;
    if (!video || isAnalyzing) return;
    const id = (runId.current += 1);
    const cancelled = () => id !== runId.current;
    setIsAnalyzing(true);
    setError('');
    setAnalysisResult(null);
    try {
      video.pause();
      setIsPlaying(false);
      setScanProgress(0);
      const found = await findKeyFrame(
        video,
        selectedExercise,
        (f) => !cancelled() && setScanProgress(f),
        cancelled
      );
      if (cancelled()) return;
      if (found === null) {
        throw new Error('We could not find you in this video. Film from the side with your whole body in frame.');
      }
      if (!found.detected) {
        const name = exercise.name.toLowerCase();
        throw new Error(
          exercise.hold
            ? `No ${name} hold detected. We found a person, but not holding still in the position. Film the full hold from the side, or check you picked the right exercise.`
            : `No ${name} detected. We found a person, but not the movement. Film at least one full rep from the side, or check you picked the right exercise.`
        );
      }
      await seekTo(video, found.time);
      if (cancelled()) return;
      await checkCurrentFrame(id);
    } catch (err: any) {
      if (!cancelled()) setError(err.message || 'Failed to analyze form');
    } finally {
      // A cancelled run must not touch the state of the run that replaced it
      if (!cancelled()) {
        setScanProgress(null);
        setIsAnalyzing(false);
      }
    }
  };

  // Draw keypoints on canvas
  useEffect(() => {
    if (!canvasRef.current || !videoRef.current || keypoints.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw connections
    const connections = [
      [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // Arms
      [11, 23], [12, 24], [23, 24], // Torso
      [23, 25], [25, 27], [24, 26], [26, 28], // Legs
    ];

    ctx.strokeStyle = '#ededed';
    ctx.lineWidth = 2;

    connections.forEach(([i, j]) => {
      if (keypoints[i] && keypoints[j]) {
        ctx.beginPath();
        ctx.moveTo(keypoints[i].x * canvas.width, keypoints[i].y * canvas.height);
        ctx.lineTo(keypoints[j].x * canvas.width, keypoints[j].y * canvas.height);
        ctx.stroke();
      }
    });

    // Draw keypoints
    keypoints.forEach((point, idx) => {
      if (idx > 10) { // Skip face landmarks for cleaner visualization
        ctx.fillStyle = '#c6ff1a';
        ctx.beginPath();
        ctx.arc(point.x * canvas.width, point.y * canvas.height, 5, 0, 2 * Math.PI);
        ctx.fill();
      }
    });
  }, [keypoints]);

  // Score status: semantic colour only
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-[#4cc38a]';
    if (score >= 60) return 'text-[#d6a54a]';
    return 'text-[#e5484d]';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-[#4cc38a]';
    if (score >= 60) return 'bg-[#d6a54a]';
    return 'bg-[#e5484d]';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs work';
  };

  const getStatusIcon = (status: 'good' | 'warning' | 'error') => {
    switch (status) {
      case 'good': return <CheckCircle className="h-4 w-4 text-[#4cc38a]" strokeWidth={1.5} />;
      case 'warning': return <AlertTriangle className="h-4 w-4 text-[#d6a54a]" strokeWidth={1.5} />;
      case 'error': return <XCircle className="h-4 w-4 text-[#e5484d]" strokeWidth={1.5} />;
    }
  };

  const getStatusText = (status: 'good' | 'warning' | 'error') => {
    switch (status) {
      case 'good': return 'text-[#4cc38a]';
      case 'warning': return 'text-[#d6a54a]';
      case 'error': return 'text-[#e5484d]';
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-gray-400" strokeWidth={1.5} />
      </div>
    );
  }

  const exercise = getExercise(selectedExercise) ?? EXERCISES[0];
  const selectedName = exercise.name;

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Page header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Form check <span className="ml-2 align-middle font-mono text-xs font-normal text-gray-400">beta</span></h1>
          <p className="mt-2 text-sm text-gray-300">
            Upload a side-on video of a set. Your joints are measured in the browser, so the video never leaves your device
          </p>
        </div>

        <ExercisePicker value={selectedExercise} onChange={changeExercise} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Video section */}
        <section className="rounded-2xl border border-white/[0.08] bg-gray-800">
          <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-5">
            <h2 className="flex items-center gap-2 text-sm font-medium text-gray-100">
              <Video className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
              Video
            </h2>
            <span className="text-meta">{selectedName}</span>
          </div>

          <div className="p-5">
            {!videoSrc ? (
              /* Upload area */
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-video cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-gray-900 px-6 text-center transition-colors duration-150 ease-out hover:border-white/[0.24] hover:bg-gray-950"
              >
                <Upload className="mb-4 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
                <h3 className="mb-1 text-[15px] font-medium text-gray-100">Upload a video of your set</h3>
                <p className="mb-6 max-w-sm text-sm text-gray-400">
                  Film from the side, whole body in frame. We check {exercise.moment} automatically
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button type="button" className="btn-secondary h-9 px-4">
                    Choose file
                  </button>
                  {exercise.sample && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        trySample();
                      }}
                      className="btn-accent h-9 px-4"
                    >
                      Try a sample {exercise.name.toLowerCase()}
                    </button>
                  )}
                </div>
                <p className="mt-4 text-xs text-gray-500">
                  {exercise.sample
                    ? 'No clip handy? Try the sample to see how the check reads'
                    : `No sample clip for the ${exercise.name.toLowerCase()} yet. Upload your own to try it`}
                </p>
              </div>
            ) : (
              /* Video player */
              <div className="space-y-4">
                <div className="viewfinder p-2">
                  <div className="relative aspect-video overflow-hidden rounded-lg bg-gray-950">
                    <video
                      ref={videoRef}
                      src={videoSrc}
                      className="h-full w-full object-contain"
                      onEnded={() => setIsPlaying(false)}
                    />
                    <canvas
                      ref={canvasRef}
                      className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                    />
                  </div>
                </div>

                {exercise.sample && videoSrc === exercise.sample.src && (
                  <p className="text-xs text-gray-500">
                    Sample clip: stock footage from{' '}
                    <a href={exercise.sample.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-gray-300">
                      {exercise.sample.credit}
                    </a>
                    , used under the Mixkit free license.
                  </p>
                )}

                {/* Video controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={togglePlayback}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="btn-secondary h-11 w-11 px-0"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" strokeWidth={1.5} />
                    ) : (
                      <Play className="h-4 w-4" strokeWidth={1.5} />
                    )}
                  </button>

                  <button
                    onClick={analyzeSet}
                    disabled={isAnalyzing || modelState !== 'ready'}
                    className="btn-accent flex-1"
                  >
                    {scanProgress !== null ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                        Scanning {Math.round(scanProgress * 100)}%
                      </>
                    ) : isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                        Checking
                      </>
                    ) : (
                      <>
                        <ScanLine className="h-4 w-4" strokeWidth={1.5} />
                        {exercise.hold ? 'Check the hold' : `Find ${exercise.moment} and check`}
                      </>
                    )}
                  </button>

                  <button
                    onClick={resetAnalysis}
                    aria-label="Remove video"
                    title="Remove video"
                    className="btn-secondary h-11 w-11 px-0"
                  >
                    <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleFileUpload}
              className="hidden"
            />

            {modelState === 'loading' && (
              <p className="mt-4 flex items-center gap-2 text-xs text-gray-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                Loading the pose model (about 9 MB, once)
              </p>
            )}
            {modelState === 'failed' && (
              <p className="mt-4 text-xs text-[#e5484d]">
                The pose model could not load. Check your connection, use a recent Chrome, Safari or Firefox, and reload.
              </p>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-[10px] border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-sm text-gray-100">
                <XCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#e5484d]" strokeWidth={1.5} />
                {error}
              </div>
            )}
          </div>
        </section>

        {/* Analysis results */}
        <section className="rounded-2xl border border-white/[0.08] bg-gray-800">
          <div className="flex h-14 items-center border-b border-white/[0.08] px-5">
            <h2 className="flex items-center gap-2 text-sm font-medium text-gray-100">
              <Dumbbell className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
              Results
            </h2>
          </div>

          <div className="p-5">
            {!analysisResult ? (
              <div className="flex flex-col items-center py-16 text-center">
                <ScanLine className="mb-4 h-[18px] w-[18px] text-gray-400" strokeWidth={1.5} />
                <p className="max-w-xs text-sm text-gray-400">
                  Upload a video, then run the check
                </p>
                <div className="mt-8 w-full max-w-sm border-t border-white/[0.08] pt-5 text-left">
                  <p className="text-meta mb-3">{exercise.name}: what we measure</p>
                  <ul className="space-y-2">
                    {exercise.metrics.map((m) => (
                      <li key={m.id} className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="text-gray-300">{m.label}</span>
                        <span className="font-mono text-xs text-gray-500">
                          {m.min}°–{m.max}°
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {warnings.length > 0 && (
                  <div className="rounded-[10px] border border-[#d6a54a]/30 bg-[#d6a54a]/10 px-4 py-3">
                    <p className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-100">
                      <AlertTriangle className="h-4 w-4 text-[#d6a54a]" strokeWidth={1.5} />
                      Treat these numbers with care
                    </p>
                    <ul className="list-disc space-y-1 pl-6 text-sm text-gray-300">
                      {warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Overall score */}
                <div>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="mb-2 text-sm text-gray-300">Form score</p>
                      <p className="font-mono text-5xl font-medium leading-none tabular-nums text-gray-100">
                        {analysisResult.overallScore}
                        <span className="ml-1 text-2xl text-gray-400">/100</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm ${getScoreColor(analysisResult.overallScore)}`}>
                        {getScoreLabel(analysisResult.overallScore)}
                      </p>
                      <p className="text-meta mt-1">
                        {analysisResult.exerciseType} · {analysisResult.jointAngles.length} joints
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 h-1 overflow-hidden rounded-sm bg-gray-700">
                    <div
                      className={`h-full ${getScoreBgColor(analysisResult.overallScore)}`}
                      style={{ width: `${Math.min(Math.max(analysisResult.overallScore, 0), 100)}%` }}
                    />
                  </div>
                </div>

                {/* Feedback */}
                <div>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                    <Info className="h-4 w-4 text-gray-400" strokeWidth={1.5} />
                    Coach feedback
                  </h3>
                  <p className="text-[15px] leading-relaxed text-gray-100">{analysisResult.feedback}</p>
                </div>

                {/* Joint angles */}
                {analysisResult.jointAngles.length > 0 && (
                  <div>
                    <h3 className="mb-3 text-sm font-medium text-gray-300">Joint angles</h3>
                    <div className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08]">
                      {analysisResult.jointAngles.map((joint, idx) => (
                        <div key={idx} className="flex items-center justify-between px-4 py-3">
                          <div className="flex items-center gap-3">
                            {getStatusIcon(joint.status)}
                            <div>
                              <p className="text-sm text-gray-100">{joint.name}</p>
                              <p className="text-meta mt-0.5">
                                Ideal {joint.idealMin}°–{joint.idealMax}°
                              </p>
                            </div>
                          </div>
                          <p className={`font-mono text-lg tabular-nums ${getStatusText(joint.status)}`}>
                            {joint.angle.toFixed(1)}°
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Issues */}
                {analysisResult.issues.length > 0 && (
                  <div>
                    <h3 className="mb-3 text-sm font-medium text-gray-300">Fix these</h3>
                    <div className="space-y-2">
                      {analysisResult.issues.map((issue, idx) => (
                        <div
                          key={idx}
                          className="flex gap-3 rounded-[10px] border border-white/[0.08] bg-gray-900 px-4 py-3"
                        >
                          <span
                            aria-label={`${issue.severity} severity`}
                            className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${
                              issue.severity === 'high'
                                ? 'bg-[#e5484d]'
                                : issue.severity === 'medium'
                                ? 'bg-[#d6a54a]'
                                : 'bg-gray-500'
                            }`}
                          />
                          <div>
                            <p className="text-sm text-gray-100">{issue.issue}</p>
                            <p className="mt-1 text-sm text-gray-400">{issue.suggestion}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tips */}
                {analysisResult.tips.length > 0 && (
                  <div>
                    <h3 className="mb-3 text-sm font-medium text-gray-300">Cues for next set</h3>
                    <ol className="space-y-2">
                      {analysisResult.tips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-sm text-gray-300">
                          <span className="text-meta mt-0.5 w-4 flex-shrink-0">{idx + 1}</span>
                          {tip}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Limits and warnings */}
      <section className="mt-12 rounded-2xl border border-white/[0.08] bg-gray-800 p-6">
        <h2 className="mb-4 flex items-center gap-2 text-[15px] font-medium text-gray-100">
          <AlertTriangle className="h-4 w-4 text-[#d6a54a]" strokeWidth={1.5} />
          What this can and cannot do
        </h2>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-medium text-gray-300">For a good reading</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-gray-400">
              <li>Film from the side, at hip height, with the phone still and your whole body in frame.</li>
              <li>Use good light and clothes that show your joints. Baggy clothes hide hips and knees.</li>
              <li>Keep the bar and plates from covering your hips, and keep other people out of the shot.</li>
              <li>{exercise.name}: {exercise.filming} We check {exercise.moment}.</li>
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium text-gray-300">Limits</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-gray-400">
              <li>It works from a flat 2D video, so angles are estimates, often off by 5 to 10 degrees or more.</li>
              <li>Camera angle changes the numbers. A view that is not truly side-on will misread depth and lean.</li>
              <li>It measures joint angles only. It does not see bar path, foot grip, balance or how heavy the load is.</li>
              <li>The &quot;ideal&quot; ranges are general guidelines, not a fit for your body or mobility.</li>
              <li>Coaching text is written by an AI model from the measured angles and can be wrong.</li>
              <li>Not medical advice and not a diagnosis. Stop if something hurts, and see a qualified coach or clinician about pain or injury.</li>
            </ul>
          </div>
        </div>
        <p className="mt-6 text-xs text-gray-500">
          Privacy: the video stays on your device. Only the joint coordinates of the checked frame are sent to the server.
        </p>
      </section>

      {/* How it works */}
      <section className="mt-12 border-t border-white/[0.08] pt-8">
        <h2 className="mb-6 text-[15px] font-medium text-gray-100">How it works</h2>
        <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Pick the lift', body: `Search ${EXERCISES.length} exercises by name or muscle group` },
            { title: 'Upload your set', body: 'A side-on video with your whole body in frame' },
            { title: 'Find the moment', body: 'The key point of your rep is found and measured in your browser' },
            { title: 'Read the fixes', body: 'Coach feedback and cues for your next set' },
          ].map((step, idx) => (
            <li key={step.title} className="flex gap-3">
              <span className="text-meta mt-0.5">{String(idx + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="mb-1 text-sm font-medium text-gray-100">{step.title}</h3>
                <p className="text-sm text-gray-400">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
