# Stage 3 scanner

The scanner now uses `gemini-3.5-flash-lite`. Google deprecated Gemini 2.5
Flash and restricted access to existing users; new projects can return HTTP
404. This follows the [official replacement recommendation](https://ai.google.dev/gemini-api/docs/deprecations#gemini-2.5-flash-models).
The selected model supports image input and structured output. Tests verify
the exact request endpoint; live project access still requires device testing.

The scanner tab and library camera shortcut support batches of up to five
images. Gallery selection has a native selection limit and a second application
guard; camera capture is unavailable when the batch is full. Images are resized
to a maximum dimension of 1800 pixels and encoded as JPEG at quality 0.8 before
upload. The compressed payload is bounded to 8 MiB per image. Only two jobs run
at once, including compression. Intermediate compressed images are deleted.

Users enter their Gemini key in the scanner. It is stored exclusively using
Expo SecureStore; no environment variable or bundled credential is used. Key
deletion is available on the same screen. Processing explicitly sends images
to Google's Gemini 3.5 Flash-Lite endpoint and requires connectivity. Reading saved
songs remains offline. No automatic retries incur unexpected extra requests.

Each photo has an independent pending/processing/review/saved/discarded/error
state in a transient Zustand store. Errors may be retried explicitly; canceled
and timed-out jobs do not save songs. A batch can be canceled or cleared. The
queue is not persisted across process termination; original picker/camera
files live in system-managed cache. Do not rely on drafts as permanent storage.

Structured responses are validated with Zod and incomplete generations are
rejected. Only the first unreviewed draft can enter the existing tactile editor.
The user checks title, author, inferred original key, lyrics and chords; the
normal editor validation and explicit save are required before SQLite writes.
Successful save returns to the scanner and unlocks the next review. No song is
automatically saved by OCR. Photographs may produce imperfect text/harmony.

## Verification

The complete unit/integration suite passes 38 tests, including 28 domain tests.
New queue tests verify five-image rejection and the two-worker bound while
processing each image exactly once. TypeScript and ESLint pass. Expo public
configuration resolves successfully and the Android Metro/Hermes export passes.
This export checks JavaScript bundling, not native compilation or camera access.

Real Gemini calls were not made: no API credential was supplied for testing.
Native camera/gallery permissions, secure storage and the complete OCR review
flow require device QA with a user-configured Gemini key and network access.
Rebuild the development client with `npm run android` (or `npm run ios` on
macOS) after installing the new native modules. Expo Go cannot load the earlier
custom pedal module. No Stage 4 voice implementation is included.

API references: [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output),
[image input](https://ai.google.dev/gemini-api/docs/image-understanding),
[Expo SDK 58 camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/), and
[image picker](https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/).
