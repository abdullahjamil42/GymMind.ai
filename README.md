# GymMind.ai

An AI fitness app: a weekly training plan, meal logging from a plain sentence, a coach chatbot, and form checks from your own videos. The form check runs pose detection in the browser, so the video never leaves the device.

Live: https://gymmindai.vercel.app

## What it does

| Feature | How it works |
|---|---|
| Weekly plan | Built from goal, experience, body stats and the days left in the week (today to Sunday). You choose how many days you will train. Rebuilds are offered when the week rolls over or the profile changes. |
| Form check | MediaPipe Pose Landmarker in the browser finds the key frame of a clip (for example the bottom of a squat). The joint angles are scored against per-exercise ranges. 13 exercises, searchable picker, sample clips for 6 of them. |
| Nutrition | Describe a meal in plain words. The model returns foods with calories and macros. A keyword table is the fallback if the model fails. |
| Coach chat | Short, on-topic answers using the user's profile. Anything off topic gets one fixed reply. Capped per user per day. |
| Progress and routine analyzer | Weight and streak tracking; a split and muscle-balance review. |

## How the form check works

1. The video is decoded in the browser. Only the joint coordinates of one frame are sent to the server.
2. The client picks the frame in two passes (coarse, then fine around the two best candidates), about 30 pose reads for any clip length.
3. Landmarks are oriented so the camera-facing side is always read, and x is scaled by the video's aspect ratio so angles are true.
4. The server scores each metric against the exercise's range (full marks inside it, falling to zero 30 degrees outside; critical metrics weigh double).
5. The language model only writes the summary and tips from the measured angles. It does not decide the score.

The exercise registry is a single file: [src/lib/pose/exercises.ts](src/lib/pose/exercises.ts). Adding an exercise means adding one entry with its joints, ranges, cues and filming advice.

Limits, stated in the app too: filmed from the side only, the far limb is unreliable, ranges are general guidelines, and it is not medical advice. Real-footage accuracy has been inspected for squat, deadlift, push-up and sit-up; the other exercises are beta.

## Stack

Next.js 14 (App Router), TypeScript, Tailwind CSS, NextAuth (credentials and Google), MongoDB with Mongoose, MediaPipe Tasks Vision, Recharts. Deployed on Vercel.

LLM providers behind one client ([src/lib/ai/llm-client.ts](src/lib/ai/llm-client.ts)): Groq, Gemini, OpenAI, or any OpenAI-compatible server (Ollama, LM Studio).

## Run it locally

```bash
git clone https://github.com/abdullahjamil42/GymMind.ai.git
cd GymMind.ai
npm install
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:3000
```

Needs Node 18.17 or newer and a MongoDB database (Atlas free tier is fine).

Minimum environment:

```
MONGODB_URI=
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
LLM_PROVIDER=groq
GROQ_API_KEY=
```

Other options are documented in [.env.example](.env.example): `GEMINI_API_KEY`, `LOCAL_LLM_*`, Google sign-in, `CHAT_DAILY_LIMIT` (default 30 messages per user per day).

Scripts: `npm run dev`, `npm run build`, `npm start`, `npm run lint`, `npm run type-check`.

## Project layout

```
src/
  app/
    (auth)/            login and signup
    (protected)/       dashboard, plan, workout session, nutrition, form check, progress, chat, profile
    api/               route handlers (chat, nutrition, form-analysis, workout-plan, user, progress)
  components/          app shell, form-check picker, landing sections
  lib/
    ai/                LLM client, prompts, plan generator
    pose/              exercise registry, MediaPipe detector
    client/            short-lived GET cache for page switches
public/
  mediapipe/           pose model and WASM, served locally
  samples/             sample clips (Mixkit free license, credited in the app)
```

## Known gaps

- No automated tests yet.
- Form-check ranges for most non-squat exercises are not validated against real footage.
- The lunge reads only the near-side leg.
- No billing or rate limiting beyond the daily chat cap.
