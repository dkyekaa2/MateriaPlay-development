# MateriaPlay — AI-Assisted RPG Learning Platform

> **"Learn. Explore. Conquer."**

MateriaPlay transforms educational documents (**PDF**, **DOCX**, **TXT**, or **direct text notes**) into browser-playable **2D Top-Down RPG + Visual Novel + Turn-Based Knowledge Battle** worlds powered by **Phaser.js**, **Next.js App Router**, and a stateless **Express.js** extraction & AI generation API.

All uploaded PDFs, extracted learning units, generated RPG worlds, characters, inventory, and learning progress are stored **temporarily in browser storage (`localStorage`)** — **no database setup required**. Clearing browser cache or switching devices resets temporary data automatically.

---

## Key Capabilities

- **Zero-Database Temporary Storage**: Uploaded PDFs, custom worlds, characters, and progress live in browser cache (`localStorage`), with a built-in **Clear Temporary Data** action in Settings.
- **Stateless Material Processing & AI Pipeline**: In-memory PDF (`pdfjs-dist`), DOCX (`mammoth`), and TXT extraction, topic & concept analysis, source-grounding verification (`needsReview` flagging), and Zod-validated `WorldConfig` generation.
- **Provider-Agnostic AI + Offline DEMO MODE**: Switch via `AI_PROVIDER` between `demo` (deterministic offline generator), `openai` (OpenAI or compatible endpoints), and `gemini` (Google Gemini API).
- **Bilingual Interface (`EN` / `ID`)**: Full English and Bahasa Indonesia support in Settings and across all dashboards and RPG HUDs.
- **Phaser.js 2D RPG Runtime**: Top-down tilemaps, Arcade Physics collisions, WASD/Arrow/Touch movement, NPC visual-novel mentors, quest tracking, and canvas turn-based knowledge battles.

---

## Quick Start

### 1. Prerequisites
- **Node.js** 20+

### 2. Environment Setup
```bash
cp .env.example .env
```

### 3. Install & Run
```bash
npm install
npm run dev
```
- **Web App**: http://localhost:3000
- **Stateless API**: http://localhost:4000/api/health

### Demo Profiles (No Account/Password Required)
- Enter any **Username** on `/login`, or use one-click demo profiles:
  - **Creator**: `Prof. Aria`
  - **Player**: `Aiden`

### Verification Commands
```bash
npm run typecheck
npm run lint
npm run build
npx tsx --env-file=.env scripts/verify-e2e.ts
```
