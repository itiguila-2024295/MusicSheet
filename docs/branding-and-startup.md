# Branding and startup

The fixed launcher icon uses the supplied Guitarra artwork. Android adaptive
foreground and monochrome resources leave a safe margin for launcher masks.
The source SVGs and PNGs remain under docs/AppIcon. Generate derived resources
with scripts/generate-brand-assets.py (Python with Pillow); no runtime image
processing or downloaded artwork is needed.

The native splash uses the Piano symbol over #0A0A0A. A native SVG/Reanimated
intro recreates the supplied HTML's falling keys, center-key tint/press, rings
and Newsreader wordmark in 1.8 seconds, followed by a 180 ms fade. It is silent,
has no fake progress bar and uses bundled fonts. There is no WebView or video.

Fonts and the database initialize concurrently. The native splash remains until
the React startup surface is mounted and fonts resolve. The intro runs while
database initialization continues; saved preferences select its palette. It
reveals the library only after both initialization and the animation complete.
A slow initialization shows a small activity indicator rather than restarting
the animation. Initialization errors bypass the remaining animation. System
reduced-motion settings use the final static logo and immediate reveal.

The overlay belongs to the root app lifetime, so changing tabs or resuming from
the background does not replay it. A new process starts a new intro. Settings
shows a theme-aware wordmark and logo previews; reading screens stay unchanged.

Startup policy tests cover both initialization/animation completion orders and
error reveal. Device-specific launch behavior must also be checked in release
builds, because development clients have a different native splash experience.

Verification: TypeScript, ESLint and all 112 tests pass. A standalone Android
x86_64 release was installed over the existing emulator app. Captures verified
Piano and saved Guitarra startup palettes, Settings logo previews, and return to
the library without replay after bringing the existing task to the foreground.
With Android TRANSITION_ANIMATION_SCALE set to zero, the startup skipped the
animated sequence and revealed the library. The emulator setting was restored.
No startup exceptions appeared in the captured application logs. These are
functional checks, not physical-tablet or iOS performance measurements.

The ARM32/ARM64 release build also completed successfully. The test artifact is
outputs/apk/cancionero-0.4.6-universal.apk (versionCode 13), signed with the same
certificate as the earlier test releases so it can be installed as an update.
