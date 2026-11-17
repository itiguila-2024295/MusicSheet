# Role
You are a Senior React Native & Mobile Systems Architect specializing in offline-first applications, digital signal/audio processing on mobile, and clean domain-driven TypeScript architectures. You are operating inside a terminal-based coding environment (Claude Code / Codex) with direct filesystem access.

---

# Context

## 1. Project Vision & Purpose
We are building **Cancionero**, a cross-platform mobile application (**Android & iOS**) designed under a strict **offline-first** philosophy for personal repertoire management, chord sheet reading, and real-time live performance assistance. Inspired by LaCuerda.net but engineered to eliminate mobile web limitations, it stores all songs locally without network dependency and automates live workflows through smart setlists, batch camera-to-ChordPro digitization, and offline voice-triggered song transitions.

## 2. Technical Stack
- **Framework & Language:** React Native with **Expo** and strict **TypeScript**.
- **Navigation:** **Expo Router** (file-based routing with a floating bottom tab bar: `Canciones`, `Setlists`, `Escáner`, `Ajustes`).
- **Styling:** **Tailwind CSS via NativeWind**, replicating the exact design tokens, typography, and layout of `docs/design-prototype.html`.
- **Reactive State Management:** **Zustand** (managing active setlist session, auto-scroll state/speed, temporary key transposition, capo offsets, and batch scanner queue state).
- **Local Persistence:** **SQLite** via `expo-sqlite` + **Drizzle ORM** (relational schema for songs and setlists, cascade deletes, fast offline full-text search). **JSON** is used exclusively as a portable backup/import/export format validated with **Zod**.
- **On-Device Voice Recognition (Stage Mode):** 100% offline transcription via `whisper.rn` (or native OS speech engine fallback) paired with **Levenshtein fuzzy string matching** strictly bounded to the lyrics of the active setlist.
- **Multimodal Vision OCR (Batch Scanner):** Native camera capture (`expo-camera`) or multi-photo gallery selection (`expo-image-picker`) strictly capped at **maximum 5 images per batch** to prevent memory spikes and API rate-limit errors. Images are compressed locally via `expo-image-manipulator` and processed through a **concurrency-limited queue (max 2 concurrent requests)** against the **Gemini 2.5 Flash** multimodal API, returning structured ChordPro drafts queued for individual user review before saving to SQLite. API credentials must be stored via `expo-secure-store`.
- **Icons & Fonts:** `lucide-react-native` (`music`, `search`, `camera`, `list`, `plus`, `chevron-left`, `mic`, `chevrons-down`, `sliders`) and Expo Google Fonts: **`Newsreader`** (500, 600) for titles, musical keys, and chord emphasis; **`Figtree`** (400, 500, 600) for UI controls and lyrics.

## 3. Three-Layer Modular Architecture
1. `src/domain/`: **100% pure TypeScript** business logic completely decoupled from React, Expo, or SQLite so it can be unit-tested independently:
   - ChordPro bracket parser (`[G]word` -> structured syllable/chord segments & section headers).
   - Musical transposition engine with strict enharmonic spelling rules (selecting sharps vs. flats based on target key signature).
   - American (`C, D, E, F, G, A, B`) <-> Latin (`Do, Re, Mi, Fa, Sol, La, Si`) notation formatter.
   - Capo shape calculator (`soundingKey - capoOffset`).
   - Bounded Levenshtein fuzzy matcher for live lyric detection.
2. `src/data/`: Drizzle ORM schemas, SQLite migrations & repositories, Zod import/export validators, `expo-secure-store` credential helpers, and external adapters (Gemini 2.5 Flash throttled vision queue service & `whisper.rn` audio listener).
3. `src/features/` & `app/`: Expo Router screens and feature-sliced UI components (Library, ChordPro Viewer, Tactile Chord Editor, Batch Camera/Gallery Scanner, Setlist Manager, and OLED Stage Mode).

## 4. Visual Design Tokens (from `docs/design-prototype.html`)
Implement a Theme Provider / CSS variable token system supporting four modes:
- **`guitarra` (Light Default):** `bg: #FAF7F2`, `surf: #FFFFFF`, `ink: #2B1D14`, `mute: #7A6757`, `line: #E6DCCD`, `acc: #8A4B24`, `accsoft: #F1E4D6`, `onacc: #FFFFFF`.
- **`piano` (Dark):** `bg: #0A0A0A`, `surf: #171717`, `ink: #F2EEE4`, `mute: #8C877C`, `line: #2A2927`, `acc: #D8C9A3`, `accsoft: #26241F`, `onacc: #0A0A0A`.
- **`chelo` (Warm Dark):** `bg: #1F1412`, `surf: #2B1C18`, `ink: #F1E3D3`, `mute: #A58C7A`, `line: #43302A`, `acc: #E0A663`, `accsoft: #3A2822`, `onacc: #1F1412`.
- **`stage` (OLED Live Mode):** `bg: #000000`, `card: #0D0D0D`, `ink: #F2EEE4`, `mute: #8C877C`, `line: #2A2927`, `acc: #D8C9A3`.

**Key UI Behaviors from Prototype:**
- **Library Screen:** Header (`Mi repertorio`) + camera shortcut icon button, search bar (`Buscar título, letra o autor`), filter chips (`Todas`, `Favoritas`, `Recientes`), song list showing title, artist, and right-aligned `Newsreader` key badge, floating `Nueva canción` button, and a translucent pill-shaped bottom tab bar that minimizes smoothly on downward scroll and expands on upward scroll.
- **Song Viewer Screen:** Interactive 1-octave piano-roll key selector (7 white keys, 5 black keys), segmented toggle (`C D E` | `Do Re Mi`), Capo stepper (`−` `0` `+`), Auto-scroll toggle & speed control, and vertically stacked chord-over-syllable rendering that never misaligns across font sizes or screen widths.
- **Stage Mode (OLED):** Pure `#000000` background, wake-lock active (`expo-keep-awake`), orientation lock, oversized high-contrast chords/lyrics, Bluetooth pedal support (keyboard/media page-turn events), and a bottom live-listening dock with pulsing mic indicator, next song preview, progress bar, and a cancelable 3-second countdown (`Cambiando en 3…` + `Cancelar cambio`) before auto-advancing.

## 5. Four-Stage Incremental Roadmap
- **Stage 1:** Project setup (Expo Router, NativeWind, Drizzle + `expo-sqlite`), `src/domain/` musical engine + unit tests, Theme system (`Guitarra`, `Piano`, `Chelo`), Library screen, and Song Viewer (piano key transposer, capo calculator, American/Latin notation, auto-scroll).
- **Stage 2:** Tactile Chord Editor (paste plain lyrics -> tap any word/syllable to open quick chord keypad with roots, accidentals, `m`, `7`, `maj7`, `sus4`, slash bass), Setlists with per-song custom saved keys, and Stage Mode (OLED UI, wake-lock, orientation lock, manual & Bluetooth pedal navigation).
- **Stage 3:** Batch Camera & Gallery Scanner (`expo-camera` / `expo-image-picker` capped at **5 photos max per batch** + `expo-image-manipulator` compression) with a throttled processing queue (max 2 concurrent Gemini 2.5 Flash requests), individual progress status per photo, and a step-by-step ChordPro review queue into the editor before persisting.
- **Stage 4:** Offline voice listening engine in Stage Mode (`whisper.rn` + bounded Levenshtein matching against active setlist lyrics) with the cancelable 3-second countdown UI.

---

# Instruction

Follow a **two-phase gated execution workflow**:

1. **Immediate First Action (Phase 0 — Architecture & Contracts Blueprint):**
   - Inspect the current workspace directory and read `docs/design-prototype.html` as the exact visual reference.
   - Without writing feature implementation code yet, produce and present:
     a) The complete proposed directory and file tree (`app/`, `src/domain/`, `src/data/`, `src/features/`, `src/theme/`).
     b) The exact **TypeScript interfaces and contracts** (Song, Setlist, SetlistItem, ParsedChordLine, ChordSegment, BatchScanItem, ThemeName, ThemeTokens, and Zustand store slices).
     c) The dependency list and configuration blueprint for **Expo Router + NativeWind + Drizzle ORM (`expo-sqlite`)**.
   - **STOP immediately after presenting Phase 0 and ask for my explicit approval before creating source files or starting Stage 1.**

2. **Subsequent Execution (Stages 1 to 4):**
   - Treat this document as the permanent project constitution.
   - Execute **only one stage at a time** when I instruct you to proceed.
   - At the end of each stage, verify TypeScript compilation (`tsc --noEmit`) and domain unit tests, summarize what was built, and wait for my confirmation before advancing to the next stage.

---

# Constraints
- **Language Policy:** Write all code, file names, directories, TypeScript types, variables, functions, tests, and technical documentation strictly in **English**. Keep user-facing UI labels, placeholders, and sample song data in **Spanish** matching the HTML prototype.
- **Strict Separation of Concerns:** Never import `react`, `react-native`, `expo-*`, or `drizzle-orm` inside `src/domain/`. All music theory, parsing, transposition, and fuzzy matching must remain pure, deterministic TypeScript.
- **Type Safety & Validation:** Zero `any` types. Validate all external inputs (JSON backup imports and Gemini 2.5 Flash responses) with **Zod** schemas before persisting to SQLite.
- **Batch Scanner Limits:** Strictly enforce the maximum of **5 images per batch** in the UI picker and processing queue, with a concurrency limit of **2 simultaneous API requests** and sequential user review/save per song.
- **Security:** Never hardcode API keys or bundle them in client environment variables exposed in production builds; use `expo-secure-store` for user-configured API keys.
- **Scope Discipline:** Never skip ahead to future stages or scaffold unrequested features prematurely.

---

# Examples

## Example 1: `src/domain/` ChordPro Parser, Enharmonic Transposer & Capo Engine

```ts
// Expected behavior & contracts for src/domain/music/

export type NotationSystem = 'american' | 'latin';

export interface ChordSegment {
  chord: string | null; // e.g., "G", "Em7", "D/F#", or null for plain text
  lyric: string;        // e.g., "Bajo la luz de la "
}

export interface ParsedLine {
  type: 'section' | 'lyric';
  sectionTitle?: string;
  segments: ChordSegment[];
}

// Semitone index mapping: C=0, C#/Db=1, D=2, D#/Eb=3, E=4, F=5, F#/Gb=6, G=7, G#/Ab=8, A=9, A#/Bb=10, B=11
// Keys that conventionally prefer flats: Db(1), Eb(3), F(5), Ab(8), Bb(10)
const FLAT_KEY_INDICES = new Set([1, 3, 5, 8, 10]);

// Example Transformation:
// Raw ChordPro line: "[G]Bajo la luz de la [D]tarde"
// Original Song Key: "G" (index 7)
// Target Sounding Key: "F" (index 5) | Capo: 2 | Notation: "latin"
//
// Calculation:
// 1. Written shape key index = ((5 - 2) % 12 + 12) % 12 = 3 (Eb -> in FLAT_KEY_INDICES => use flats)
// 2. Semitone delta from original (7) to written shapes (3) = -4 semitones
// 3. "[G]" (7 - 4 = 3) -> "Eb" -> Latin: "Mib"
// 4. "[D]" (2 - 4 = 10) -> "Bb" -> Latin: "Sib"
//
// Output ParsedLine:
// {
//   type: 'lyric',
//   segments: [
//     { chord: 'Mib', lyric: 'Bajo la luz de la ' },
//     { chord: 'Sib', lyric: 'tarde' }
//   ]
// }


// Translating the HTML prototype's aligned chord-over-syllable line (.ln / .sg) into NativeWind
import React from 'react';
import { Text, View } from 'react-native';
import type { ParsedLine } from '@/domain/music/types';

interface ChordLineProps {
  line: ParsedLine;
  isStageMode?: boolean;
}

export function ChordLine({ line, isStageMode = false }: ChordLineProps) {
  if (line.type === 'section') {
    if (isStageMode) return null;
    return (
      <Text className="font-figtree-semibold text-xs text-mute mt-3 mb-1.5">
        {line.sectionTitle}
      </Text>
    );
  }

  return (
    <View ${isStageMode 'mb-2'}`} 'mb-3.5' : ? className="{`flex-row" flex-wrap>
      {line.segments.map((segment, index) => (
        <View className="flex-col" key="{index}">
          <Text 'font-figtree-semibold : ? className="{" h-[18px] h-[26px] isStageMode pr-1.5 pr-2 text-[#D8C9A3]' text-[13px] text-[19px] text-acc' }>
            {segment.chord ?? ' '}
          </Text>
          <Text 'font-figtree : ? className="{" isStageMode leading-[20px] leading-[27px] text-[#F2EEE4]' text-[15px] text-[21px] text-ink' }>
            {segment.lyric || ' '}
          </Text>
        </View>
      ))}
    </View>
  );
}