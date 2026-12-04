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

const SUPPORTED_EXERCISES = [
  { id: 'squat', name: 'Squat', description: 'Lower body' },
  { id: 'pushup', name: 'Push-up', description: 'Upper body pressing' },
  { id: 'plank', name: 'Plank', description: 'Core stability' },
];

export default function FormCheckPage() {
  const { data: session, status } = useSession();
  const [selectedExercise, setSelectedExercise] = useState<string>('squat');
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [poseLoaded, setPoseLoaded] = useState(false);
  const [keypoints, setKeypoints] = useState<any[]>([]);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const poseRef = useRef<any>(null);
  const animationRef = useRef<number | null>(null);

  // Load MediaPipe Pose
  useEffect(() => {
    const loadMediaPipe = async () => {
      try {
        // Load MediaPipe scripts dynamically
        const script1 = document.createElement('script');
        script1.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1635988162/pose.js';
        script1.crossOrigin = 'anonymous';
        document.head.appendChild(script1);

        const script2 = document.createElement('script');
        script2.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1632432234/camera_utils.js';
        script2.crossOrigin = 'anonymous';
        document.head.appendChild(script2);

        const script3 = document.createElement('script');
        script3.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils@0.3.1620248257/drawing_utils.js';
        script3.crossOrigin = 'anonymous';
        document.head.appendChild(script3);

        await new Promise(resolve => setTimeout(resolve, 2000));
        setPoseLoaded(true);
      } catch (err) {
        console.error('Failed to load MediaPipe:', err);
      }
    };

    loadMediaPipe();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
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
    setIsPlaying(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Analyze single frame with simulated keypoints
  const analyzeFrame = async () => {
    if (!videoRef.current || isAnalyzing) return;

    setIsAnalyzing(true);
    setError('');

    try {
      // Pause video at current frame
      videoRef.current.pause();
      setIsPlaying(false);

      // Generate simulated keypoints based on video dimensions
      // In production, this would use actual MediaPipe pose detection
      const simulatedKeypoints = generateSimulatedKeypoints(
        videoRef.current.videoWidth,
        videoRef.current.videoHeight
      );

      setKeypoints(simulatedKeypoints);

      // Send to API for analysis
      const response = await fetch('/api/form-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseType: selectedExercise,
          keypoints: simulatedKeypoints,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      setAnalysisResult(data.analysis);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze form');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Generate simulated keypoints for demo purposes
  // In production, MediaPipe would provide real keypoints
  const generateSimulatedKeypoints = (width: number, height: number) => {
    const centerX = width / 2;
    const centerY = height / 2;

    // Create 33 landmarks matching MediaPipe Pose format
    const landmarks = [];
    
    // Simulated body pose positions (approximating a person in frame)
    const positions = [
      { x: centerX, y: centerY * 0.3 }, // nose
      { x: centerX - 10, y: centerY * 0.28 }, // left eye inner
      { x: centerX - 20, y: centerY * 0.28 }, // left eye
      { x: centerX - 30, y: centerY * 0.28 }, // left eye outer
      { x: centerX + 10, y: centerY * 0.28 }, // right eye inner
      { x: centerX + 20, y: centerY * 0.28 }, // right eye
      { x: centerX + 30, y: centerY * 0.28 }, // right eye outer
      { x: centerX - 50, y: centerY * 0.3 }, // left ear
      { x: centerX + 50, y: centerY * 0.3 }, // right ear
      { x: centerX - 15, y: centerY * 0.35 }, // mouth left
      { x: centerX + 15, y: centerY * 0.35 }, // mouth right
      { x: centerX - 80, y: centerY * 0.5 }, // left shoulder
      { x: centerX + 80, y: centerY * 0.5 }, // right shoulder
      { x: centerX - 120, y: centerY * 0.7 }, // left elbow
      { x: centerX + 120, y: centerY * 0.7 }, // right elbow
      { x: centerX - 140, y: centerY * 0.9 }, // left wrist
      { x: centerX + 140, y: centerY * 0.9 }, // right wrist
      { x: centerX - 145, y: centerY * 0.92 }, // left pinky
      { x: centerX + 145, y: centerY * 0.92 }, // right pinky
      { x: centerX - 148, y: centerY * 0.91 }, // left index
      { x: centerX + 148, y: centerY * 0.91 }, // right index
      { x: centerX - 142, y: centerY * 0.88 }, // left thumb
      { x: centerX + 142, y: centerY * 0.88 }, // right thumb
      { x: centerX - 60, y: centerY * 0.85 }, // left hip
      { x: centerX + 60, y: centerY * 0.85 }, // right hip
      { x: centerX - 65, y: centerY * 1.2 }, // left knee
      { x: centerX + 65, y: centerY * 1.2 }, // right knee
      { x: centerX - 70, y: centerY * 1.55 }, // left ankle
      { x: centerX + 70, y: centerY * 1.55 }, // right ankle
      { x: centerX - 75, y: centerY * 1.6 }, // left heel
      { x: centerX + 75, y: centerY * 1.6 }, // right heel
      { x: centerX - 65, y: centerY * 1.62 }, // left foot index
      { x: centerX + 65, y: centerY * 1.62 }, // right foot index
    ];

    return positions.map(pos => ({
      x: pos.x / width,
      y: pos.y / height,
      visibility: 0.9 + Math.random() * 0.1,
    }));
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

  const selectedName =
    SUPPORTED_EXERCISES.find((e) => e.id === selectedExercise)?.name ?? selectedExercise;

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
      {/* Page header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">Form check <span className="ml-2 align-middle font-mono text-xs font-normal text-gray-400">beta</span></h1>
          <p className="mt-2 text-sm text-gray-300">
            Upload a set and pause on a rep for coaching notes. Angles shown are a demo pose for now, not measured from your video
          </p>
        </div>

        {/* Exercise selection */}
        <div
          role="radiogroup"
          aria-label="Exercise"
          className="inline-flex rounded-[10px] border border-white/[0.08] bg-gray-800 p-1"
        >
          {SUPPORTED_EXERCISES.map((exercise) => {
            const active = selectedExercise === exercise.id;
            return (
              <button
                key={exercise.id}
                role="radio"
                aria-checked={active}
                title={exercise.description}
                onClick={() => setSelectedExercise(exercise.id)}
                className={`h-9 rounded-md px-4 text-sm transition-colors duration-150 ease-out ${
                  active
                    ? 'bg-gray-700 text-gray-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                    : 'text-gray-400 hover:text-gray-100'
                }`}
              >
                {exercise.name}
              </button>
            );
          })}
        </div>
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
                  Film from the side, whole body in frame. You will pick the {selectedName.toLowerCase()} frame to check after upload
                </p>
                <button type="button" className="btn-secondary h-9 px-4">
                  Choose file
                </button>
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
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    />
                  </div>
                </div>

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
                    onClick={analyzeFrame}
                    disabled={isAnalyzing}
                    className="btn-primary flex-1"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                        Checking frame
                      </>
                    ) : (
                      <>
                        <ScanLine className="h-4 w-4" strokeWidth={1.5} />
                        Check this frame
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
                  Upload a video, pause on a rep and choose Check this frame
                </p>
              </div>
            ) : (
              <div className="space-y-8">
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

      {/* How it works */}
      <section className="mt-12 border-t border-white/[0.08] pt-8">
        <h2 className="mb-6 text-[15px] font-medium text-gray-100">How it works</h2>
        <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Pick the lift', body: 'Squat, push-up or plank' },
            { title: 'Upload your set', body: 'A side-on video with your whole body in frame' },
            { title: 'Check a frame', body: 'Pause on a rep and run the check' },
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
