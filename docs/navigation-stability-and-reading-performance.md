# Navigation stability and reading performance

## Observed failure and limits

The supplied recording shows a light, empty navigation surface when opening a
setlist and a song. The bottom tab bar remains visible and switching tabs restores
the content. Its sampled RGB value, 242/242/242, matches the installed navigation
library's default theme background. This identifies the exposed background,
not the complete cause of the missing view.

Both affected routes previously placed a native stack below Expo BlurTargetView.
The installed expo-blur 58.0.6 Android implementation inserts a native child whose
requestLayout is deliberately a no-op. This is a plausible layout/reattachment
interaction with native screen stacks. The persistent failure from the recording
was not reproduced during the baseline emulator check; physical Android 11 / ARM32
confirmation remains necessary. The changes do not claim to prove that every
blank-screen failure has that cause.

## Changes

Android tabs now use a normal React Native View around screen stacks, allowing
ordinary native layout propagation. The floating bar retains its rounded shape,
shadow, selected state and translucent themed surface. iOS retains its blur target
and blur effect. This avoids placing Android native stacks inside a decorative
native wrapper; no music, scanning, sharing or setlist function is removed.

The application theme also supplies the navigation theme, each stack's content
background and the tab scene background. Stage Mode has an explicit black stack
background. Native startup uses a neutral dark background, and the splash is
released after fonts and database/preferences are ready (or after an initialization
error is rendered). The app does not use forced remounts, repeated reloads or an
automatic tab switch to hide the issue.

Text measurement changes:

- Reuse measurements for repeated words and chords across lines and visits.
- Include width, font size, line height, font scale and chord/lyric style in keys.
- Bound the LRU cache to 512 entries and 64,000 UTF-16 key units; skip invalid or
  oversized entries. This is an in-memory cache, not song persistence.
- Batch native measurement callbacks into one state update per line per frame.
- Remove hidden measurement Text nodes when their metrics are available.
- Memoize unchanged chord lines while preserving the existing wrapping algorithm.

Recents metadata writes run during idle time after the song can be rendered.
The repository prevents an older deferred write from moving lastOpenedAt backward.
The real song read/validation still completes before displaying its contents.

## Diagnostics and verification

The navigation probe records focus, loading phase, dimensions and elapsed times
in a 120-entry memory buffer. It does not record song IDs, titles, lyrics, photos
or credentials. Normal console tracing is development-only; release logs report
errors and loading/missing-layout conditions that remain after 1.5 seconds.
A layout event alone is not proof that the native surface was painted correctly.

TypeScript, lint and all 107 tests pass. Cache regression tests check reuse,
zoom/width/font-scale isolation and memory eviction. Repository tests check
out-of-order recents writes, alongside the existing domain and database suite.
The emulator baseline used Android API 36, x86_64, 2 GB RAM and two CPU cores;
it is not equivalent to the user's Android 11 ARM32 tablet. A one-core / 1.5 GB
attempt destabilized Android's own System UI during boot and was excluded from
application performance conclusions. No end-to-end speedup percentage is claimed.

The production x86_64 build was then installed over the emulator's development
client with the same signing certificate, preserving its library and preferences.
Four setlist opens and four song opens passed without switching tabs to recover
the content. Their immediate captures contained no default light navigation
background in the sampled central area. The real annotated song remained aligned
after changing key, notation and reading size and restoring the original view.
A later cold-start capture sampled the dark startup surface and restored Piano
library, without an all-bright central frame. An earlier capture was obstructed
by a Pixel Launcher ANR dialog and excluded; it was not an application ANR.

The final ARM release build completed successfully for armeabi-v7a and arm64-v8a.
The verified artifact is `outputs/apk/cancionero-0.4.4-universal.apk`, version 0.4.4
(Android versionCode 11, minimum API 24). Its signing certificate matches the
previous test APK, allowing installation as an update. Physical Android 11 ARM32
validation was initially pending. The user subsequently confirmed that the update
resolved the blank-screen problem on the physical tablet, with a small opening delay.
