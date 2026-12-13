# PROMPT QUEST – The AI Rescue Protocol
## Complete Project Reference Brief for Assignment-10-Gamification Report

Use this document as the source of truth when generating the final formatted Project Report. Every technical detail, file name, game mechanic, and test result below reflects the actual implemented application.

---

## 1. Title Page Details
- **Game Title:** PROMPT QUEST – The AI Rescue Protocol
- **Live Deployment URL:** `https://game-prompt-rcj8.onrender.com`
- **Group Members:** `[Insert Member Names & Roll Numbers]`
- **Course / MOOC Details:** `[Insert Course Name / Week 1–4 Prompt Engineering MOOC]`
- **Submission Folder:** `Assignment-10-Gamification`
- **Submission Deadline:** 14 December 2026

---

## 2. Introduction
- **Overview:** PROMPT QUEST – The AI Rescue Protocol is a full-stack, 2D top-down educational adventure and puzzle game built on the MERN + TypeScript + Phaser 3 stack, powered by Google's Gemini API (`gemini-3.8-flash`).
- **Purpose:** Rather than teaching Prompt Engineering through passive multiple-choice quizzes, the game embeds prompt engineering into interactive exploration, system repair, component assembly, AI output investigation, and live AI simulation.
- **Core Philosophy:** *"Don't just write a prompt. Prove that your prompt works."* Learners must craft clear, structured prompts and test them against a real AI model to restore a malfunctioning research facility.

---

## 3. Objectives
1. Teach foundational AI concepts (Artificial Intelligence, Generative AI, Large Language Models, and Prompts) through interactive circuit calibration and diagnostics.
2. Train learners to structure effective prompts using six core components: **Instruction, Context, Role, Target Audience, Constraints, and Output Format**.
3. Develop practical fluency in **Zero-shot, Few-shot, Role-based, and Structured prompting** across education, content, and business analysis scenarios.
4. Build critical AI literacy: detecting **hallucinations**, identifying unsupported claims, refining weak prompts, and enforcing **human verification** in high-stakes domains.
5. Demonstrate production-grade AI engineering practices: semantic prompt evaluation, prompt injection defense, rate limiting, queuing, circuit breaking, and persistent progression.

---

## 4. Game Concept and Design
- **Setting & Storyline:** The year is 2042. An advanced AI research facility called PROMPT QUEST has suffered a catastrophic failure. Its central AI assistant, **AIVA**, is producing incomplete, irrelevant, and unreliable outputs due to corrupted prompt-processing pipelines and poorly structured user requests.
- **Player Role:** Newly recruited **AI Systems Engineer** tasked with exploring four progressive sectors, collecting missing modules, repairing terminals, and restoring AIVA to 100% operational status.
- **World Evolution:**
  - Initially, sectors are dark (`floor_tile`), terminals show broken status (`terminal_broken`), and sector doors are locked (`door_locked`).
  - As the player restores power, calibrates circuits, and repairs AI terminals, room lighting turns on (`floor_lit`), terminals turn operational (`terminal_repaired`), and sector doors unlock (`door_open`).
- **Four Sectors (Aligned with 4-Week Curriculum):**
  1. **Sector 01 – AI Foundation Lab (The Awakening):** Power failure recovery (collect 3 Power Cells -> power Main Generator), AI Core Circuit Calibration, Parser Log Diagnostics, Explanation Module Repair (Gemini), and Context Injection Node.
  2. **Sector 02 – Prompt Engineering Workshop:** Collect Product Brief & Target Audience modules, Workshop Diagnostic, **Prompt Assembly Machine** (interactive drag/click-and-reorder workbench with distractor filtering), and **Campaign Simulation Terminal** (live Gemini execution + separate Output Quality Assessment).
  3. **Sector 03 – Advanced Prompt Arena:** Three experimental chambers—Chamber A (Role-based tutoring repair), Chamber B (collect 2 Few-Shot Example Fragments + Few-shot review classifier), Chamber C (Structured Business Analysis live Gemini simulation), plus Strategy Matrix configuration.
  4. **Sector 04 – AI Quality Control Chamber & AIVA Core:** Recover 2 Context Shards, **AI Investigation Desk** (Prompt Detective claim-flagging for hallucinations), Human Verification Gate, Grounding Debugger (Gemini), **Pipeline Sequencer** (5-stage sequence reconstruction), and **Final Boss: AIVA Core** live simulation.
- **Five Non-MCQ Interactive Mechanics:**
  1. *AI System Repair* (diagnostic panel showing broken module, weak prompt, and broken output + prompt rewrite)
  2. *Prompt Assembly Puzzle* (workbench to add, remove, reorder, and filter distractor prompt blocks)
  3. *Prompt Detective* (interactive document claim inspector to flag unsupported hallucinations)
  4. *Live Prompt Simulator* (executes prompts via Gemini and scores prompt quality vs. output quality separately)
  5. *Circuit Connection & Sequence Reconstruction Puzzles* (wire Core AI nodes to sockets; order the 5-stage processing pipeline)

---

## 5. Rules and Instructions
- **Controls:**
  - `W / A / S / D` or `Arrow Keys`: Move engineer character around the 2D laboratory
  - `E` or `Space`: Interact with nearby objects, pick up cells/fragments, open terminals, unlock doors
  - `Esc`: Pause / resume simulation or close active terminal modal
- **Scoring & Progression:**
  - Prompt-writing and simulation challenges are evaluated semantically on a `0–100` scale using challenge-specific rubrics (e.g., passing threshold `70%` or `75%`).
  - **Mission XP Rewards:** Mission 1 (`100 XP`), Mission 2 (`200 XP`), Mission 3 (`300 XP`), Mission 4 (`400 XP`), plus per-challenge XP (`25–120 XP`), excellence bonus XP (`score >= 85`), and environmental objective XP (`20–35 XP`).
  - **Idempotent Rewards:** Backend `XPTransaction` prevents duplicate XP awards for repeated submissions.
  - **Badges:** *AI Explorer* (Sector 1), *Prompt Architect* (Sector 2), *Prompt Strategist* (Sector 3), *Certified Prompt Engineer* (Sector 4).
  - **Winning Criteria:** Complete all four sectors and restore AIVA Core in Sector 04 to unlock the **Certified Prompt Engineer Certificate** (with unique certificate ID and print/PDF support).

---

## 6. Technology Stack
- **Frontend & 2D Game Engine (`client/`):**
  - React 19, TypeScript, Vite 6
  - Phaser 3 (`phaser`) for 2D top-down physics, scenes, sprites, and collisions
  - Tailwind CSS v4 (`@tailwindcss/vite`) for responsive HUD and terminal modals
  - React Router v7 (`react-router-dom`)
  - Lucide React (`lucide-react`) for icons
  - Web Audio API (`soundEngine.ts`) for synthesized sci-fi sound effects
- **Backend (`server/`):**
  - Node.js, Express.js, TypeScript (`tsx`)
  - MongoDB Atlas + Mongoose v8 (12 schemas: `User`, `UserProgress`, `Mission`, `Challenge`, `ChallengeAttempt`, `EvaluationResult`, `Badge`, `UserBadge`, `XPTransaction`, `GeminiUsage`, `GeminiRequestCache`, `Certificate`)
- **AI Integration:**
  - Official Google Gen AI JavaScript SDK (`@google/genai` v2.32.0)
  - Configurable Gemini model (`GEMINI_MODEL=gemini-3.8-flash`)
  - Zod (`zod`) for request validation and strict AI structured JSON validation
- **Security, Logging & Testing:**
  - `bcryptjs` (cost 12) password hashing, `jsonwebtoken` (HTTP-only `pq_session` cookies + Bearer auth)
  - `helmet`, `cors`, `express-rate-limit`, NoSQL injection sanitization
  - `pino` structured logging with secret redaction
  - `Vitest` + `Supertest` + `mongodb-memory-server` for automated testing
  - Deployed as a unified single-service Node + Express + Static SPA on **Render**

---

## 7. Implementation Highlights
- **Phaser–React Bridge (`gameBridge.ts`):** Decouples Phaser 3 game loops from React UI overlays, pausing Phaser keyboard capture whenever the learner types inside a prompt terminal.
- **Hybrid Prompt Evaluation Engine (`promptEvaluator.service.ts`):**
  - *Layer 1 (Rule-Based):* Checks empty, too-short, oversized (`>3000` chars), and prompt-injection patterns (`ignore previous instructions`, etc.).
  - *Layer 2 (Semantic Gemini Evaluation):* Wraps learner input in `<UNTRUSTED_LEARNER_PROMPT>` delimiters, evaluates against challenge-specific rubric weights, validates JSON with Zod, clamps criteria scores, and computes the authoritative score on the backend.
- **Separate Prompt & Output Simulation (`promptSimulator.service.ts`):** Executes the learner's prompt via Gemini and runs an independent Output Quality Assessment.
- **Centralized `GeminiService` & Resilience (`server/src/modules/gemini/`):**
  - Global in-memory rate limiter (RPM, TPM, daily budget)
  - Concurrency-bounded Request Queue with backpressure & in-flight deduplication
  - Circuit Breaker + exponential backoff with jitter for `429`/`5xx`/timeouts
  - 24-hour MongoDB evaluation cache (`GeminiRequestCache`) keyed by challenge, rubric version, model, and normalized prompt
  - Auto-scroll to evaluation results + 5-second auto-return countdown in `TerminalModal.tsx` (with a `Stay` option).
- **Supporting Screens:** Global Leaderboard (`/leaderboard`), Printable Certificate (`/certificate`), and Role-Based Admin Lab Telemetry (`/admin`).

---

## 8. Screenshots Checklist (Capture & Insert in Final Report)
1. **Landing Page (`/`)**: Overview of PROMPT QUEST – The AI Rescue Mission and Start Mission CTA.
2. **Authentication Screen (`/auth`)**: Trainee Registration / Sign-In screen.
3. **Sector 01 – Dark Lab & Power Recovery**: Top-down Phaser view showing dark floor tiles, Power Cells, and offline Generator.
4. **Sector 01 – Circuit Calibration Puzzle**: Interactive wire-routing modal connecting AI, GenAI, LLM, and Prompt nodes.
5. **Sector 02 – Prompt Assembly Machine**: Workbench modal showing component blocks (`Role`, `Context`, `Instruction`, `Audience`, `Constraints`, `Output Format`) and distractors.
6. **Live Gemini Terminal & Evaluation**: Modal showing System Diagnostic, Prompt Input, AIVA Simulated Output, Prompt Score, and Output Quality Assessment.
7. **Sector 04 – Prompt Detective & Pipeline Sequencer**: Investigation Desk flagging hallucinations and 5-stage pipeline reconstruction.
8. **Final Results – Certificate & Leaderboard (`/certificate`, `/leaderboard`)**: Earned Certified Prompt Engineer certificate and XP leaderboard.

---

## 9. User Manual
- **Accessing Online:** Open `https://game-prompt-rcj8.onrender.com`, register a trainee account (or sign in with demo credentials `trainee@promptquest.edu` / `TraineeQuest2026!`).
- **Running Locally:**
  1. Configure `.env` (from `.env.example`) with `MONGODB_URI`, `JWT_SECRET`, and `GEMINI_API_KEY`.
  2. Run `npm --prefix server install` and `npm --prefix client install`.
  3. Start backend (`npm run dev:server` on port `4000`) and frontend (`npm run dev:client` on port `5173`).
- **How to Play:**
  1. Move with `WASD` / `Arrow Keys`.
  2. Walk near glowing objects or terminals and press `E` (or `Space`) to collect items or open terminals.
  3. Complete all sector objectives to unlock the East Door and advance to the next sector.
  4. Use the top HUD to monitor XP, Level, Inventory, Sound toggle, and Sector quick-travel.
- **Troubleshooting:**
  - *Door locked:* Check the top HUD objective text to see which terminal or pickup remains in the current sector.
  - *Rate limit / busy message:* Your prompt draft is automatically preserved in `localStorage`; wait a few seconds and click Retry.
  - *MongoDB SRV timeout on Windows:* Handled automatically in `connection.ts` via `dns.setServers(['8.8.8.8', '1.1.1.1'])`.

---

## 10. Testing and Validation
Automated test suite (`npm --prefix server run test`) and production build (`npm run build`) results:
- **Test Files:** 4 passed (4/4) | **Total Tests:** 14 passed (14/14)
  1. `auth.test.ts` (4 tests): Learner registration without leaking `passwordHash`, duplicate email rejection (`409`), valid/invalid login (`200`/`401`), unauthorized & admin RBAC protection (`401`/`403`).
  2. `evaluation.test.ts` (4 tests): Layer 1 validation (empty, too-short, prompt injection flags), clamping out-of-range Gemini scores, Zod rejection of malformed JSON, and 24-hour evaluation cache hit verification.
  3. `gameProgression.test.ts` (3 tests): Idempotent XP prevention of duplicate awards, locked sector enforcement + Sector 2 unlocking + *AI Explorer* badge award, and Certificate issuance upon completing all 4 missions.
  4. `geminiResilience.test.ts` (3 tests): Global in-memory RPM rate limiting, request queue concurrency/overflow/in-flight deduplication, and Circuit Breaker open/half-open/closed recovery.
- **Build Validation:** `npm run build` (`server` `tsc -p tsconfig.json` + `client` `tsc -b && vite build`) completed with 0 errors.

---

## 11. Learning Outcomes
After completing all four sectors, learners can:
- Explain how LLMs respond to prompt specificity and context.
- Construct complete, structured prompts tailored to audience, constraints, and output format without unnecessary verbosity.
- Select and apply Zero-shot, Few-shot, Role-based, and Structured prompting strategies.
- Audit AI outputs for hallucinations, refine ungrounded prompts, and apply human verification for high-stakes tasks.

---

## 12. Conclusion and Future Scope
- **Conclusion:** PROMPT QUEST – The AI Rescue Protocol successfully transforms Prompt Engineering education from passive quizzes into an interactive, story-driven 2D adventure game backed by real Gemini AI evaluation and production-grade backend engineering.
- **Future Scope:**
  - Multiplayer / co-op team rescue missions and timed arena challenges.
  - Additional sectors covering Chain-of-Thought, Tool/Function Calling, and Multimodal prompting.
  - Instructor portal for custom sector/rubric authoring and cohort analytics export.

---

## 13. References
1. Google Gen AI JavaScript SDK (`@google/genai`): https://github.com/googleapis/js-genai
2. Gemini API Documentation: https://ai.google.dev/
3. Phaser 3 HTML5 Game Framework: https://phaser.io/
4. React, Vite, TypeScript & Tailwind CSS Documentation
5. Express.js, Mongoose & MongoDB Atlas Documentation
6. Zod Schema Validation & Vitest Testing Framework
