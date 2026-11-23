# Stage 4 offline listening

## Setup and behavior

Build the updated development client (`npm run android`, or `npm run ios` on
macOS). Expo Go cannot run the native Whisper/PCM capture modules. In Settings,
choose **Descargar modelo de voz**. The multilingual Whisper Tiny GGML model
is downloaded from the whisper.cpp model repository into app document storage;
the download is pinned to repository revision
`5359861c739e955e79d9a303bcbc70fb988958b1`, requires exactly 77,691,713 bytes and
checks the GGML header before installation. These checks detect truncation and
wrong formats; they do not constitute a cryptographic file-integrity check.
English-only `.en` weights are not used. Allow roughly 75 MB for the model
plus runtime working memory. Model setup needs internet once; recognition does
not. JSON repertoire backups do not include model weights.

Enter Stage Mode from a setlist and explicitly enable offline listening in
the dock. The OS microphone permission is required. The mic pulses only while
the listening session is active. Audio is kept in memory and is never uploaded
or written as a recording. There is no remote speech fallback or API key.
Leaving Stage Mode, backgrounding or stopping listening cancels any countdown
and releases native capture and the inference context. On return, listening
must be enabled again. Manual buttons and pedal navigation remain available.

## Recognition policy

Capture uses mono, 16 kHz, 16-bit PCM. Six-second windows are converted to
float32 PCM for local Whisper transcription in Spanish, with two inference
threads and CPU execution. Only one inference runs at once; subsequent full
windows are dropped while busy. A low-energy threshold filters silence before
inference. No previous transcripts are fed back as a prompt. Native lifecycle
operations are serialized so a new listener cannot acquire the microphone
before the previous one has released it.

Normalized text removes punctuation/case/accents. A banded Levenshtein matcher
compares sufficiently long phrases (at least five words/24 characters) only
against lyrics from the active setlist snapshot. Candidate windows are filtered
by token overlap and an edit-distance bound of 16 percent. Ties and near-ties
are rejected. Matching is bounded to 200 setlist items, 1500 words per song and
the last 12 recognized words; listening refuses larger setlists. Lyrics beyond
the per-song search bound cannot trigger a match. Duplicate/shared lyrics may
therefore require manual navigation.

Only the immediate next item can be proposed. Two consecutive independent
audio windows must identify it uniquely; other matches reset confirmation.
The UI then shows **Cambiando en 3…** and **Cancelar cambio**. The deadline uses
a monotonic clock and is rechecked against the current next item and foreground
state before advancing. Cancellation blocks that target until manual song
navigation or a listening restart. No wrapping or backward voice navigation
occurs. Audio captured before a manual transition is discarded for detection.

This is conservative lyric recognition, not guaranteed singing recognition.
Instruments, room noise, microphone placement and hardware speed affect accuracy
and latency. Two six-second confirmations plus the countdown require time;
manual navigation is appropriate when faster transitions are needed.

## Validation boundaries

Domain tests cover Spanish normalization, edit-distance bounds, fuzzy matching,
short/unrelated/ambiguous input, independent confirmations, reset behavior,
countdown deadlines and stale targets. Existing repertoire/scanner tests remain
part of the full suite. Native Android compilation and mobile bundle exports
are checked separately; neither establishes microphone accuracy in a live room.

Physical Android/iOS singing, permissions, interruptions, battery/temperature,
long-session memory use and airplane-mode operation must be verified on target
devices. Native iOS compilation requires macOS/Xcode. No real microphone audio
from the user's computer is captured during development checks.

Dependencies: `whisper.rn` 0.7.4, `@fugood/react-native-audio-pcm-stream`,
`expo-audio` for microphone permission and `buffer` for Whisper's JS bridge.
The upstream Whisper package exposes non-strict TypeScript source through its
export map. A narrow local declaration isolates that bridge without weakening
the application's strict compiler options or introducing `any` types.

The checked-in `patch-package` patch for the Android PCM module makes stop
await capture-thread shutdown, releases an initialized-but-unused recorder,
and keeps a thread-local recorder reference. This prevents a retiring capture
thread from releasing the next session's microphone. It applies on postinstall.

## Completed checks

- TypeScript compilation, 48 tests (33 domain tests), and ESLint passed.
- Android and iOS Metro/Hermes exports passed.
- Native Android debug x86_64 build succeeded with Whisper and PCM capture;
  the patched audio module was rebuilt successfully in a second APK.
- Emulator startup, voice setup screen, model download and installed-model
  detection were verified through the actual Android interface.
- The model initialized successfully and Stage Mode reached its listening
  state. Stopping and restarting capture succeeded. Starting again with Wi-Fi
  and mobile data disabled also reached the listening state; the emulator's
  prior connectivity settings were restored afterward. The emulator ran with
  host audio disabled, so this does not verify recognition of real singing.

Regression testing caught Android URI normalization deleting the installed
model during temporary cleanup. Cleanup now targets only the original cache
URI; a mocked filesystem regression test reproduces this normalization.
Another native check caught the Stage 3 image-picker plugin explicitly
blocking RECORD_AUDIO. Its microphone permission configuration now matches
Stage 4; the final merged/installed Android package includes RECORD_AUDIO.

References: [whisper.rn](https://github.com/mybigday/whisper.rn),
[multilingual model repository](https://huggingface.co/ggerganov/whisper.cpp).
