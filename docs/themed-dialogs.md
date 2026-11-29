# Themed dialogs and song creation

Application confirmations and informational alerts use the same typography, color
tokens and rounded controls as the rest of Cancionero. Stage routes use OLED tokens.
Native camera/gallery permission prompts remain managed by the operating system.

The shared dialog store queues messages and removes the current request before
running its action. A stale button cannot execute twice. Android Back and the
accessibility escape gesture invoke only the cancel action, when present; tapping
the backdrop does not confirm or dismiss a destructive operation.

AppModal registers a dialog host inside the topmost native modal so alerts from
editors, sharing and import reviews are presented above their originating window.
Closing that modal restores the underlying host. Content scrolls for large system
font sizes and short landscape screens; cards are capped at 440 logical pixels.

The library's Nueva canción action offers Escribir canción and Escanear hoja. The
latter opens the existing scanner tab. Setlist song-picking behavior is unchanged.

Validation includes TypeScript, ESLint and the full unit suite. Dialog regression
tests cover queued follow-up messages, duplicate actions, destructive dismissal
and nested modal host cleanup. All 110 tests pass. An Android release build was
installed in the emulator: light/dark dialogs, the scanner shortcut, deletion
cancellation with Back, and a confirmation above Stage Mode's native song picker
were verified. No songs were deleted or added during those confirmation checks.
Physical iOS validation is not available locally.
