# Read-only instrument scores

A song may have empty ChordPro content and multiple named instrument scores. A score contains one PDF or up to 20 ordered JPEG/PNG images. Document contents are read-only; chord transposition never changes score documents.

Import through **Nueva canción → Agregar partitura**, or open an existing song and choose **Partituras por instrumento**. Image selection order determines page order. PDFs support native zoom and scrolling; images have zoom controls and horizontal/vertical scrolling.

Files are copied into the application's persistent `scores` document directory. SQLite stores metadata and generated relative filenames, with cascading foreign keys. Limits are 15 MB per file and 40 MB per import/export package. Unused files are removed during application initialization.

**Compartir canción completa (ZIP)** exports `manifest.json` plus `scores/` files. The versioned manifest contains a song draft and instrument/page metadata; it never contains device paths. The library imports these packages after confirmation, always as new songs. Existing JSON sharing and JSON backups include chord sheets and song metadata only; they do not include score attachments. Use song ZIP packages to preserve attachments.

ZIP imports validate paths, sizes, supported signatures, manifest shape, and referenced files before persistence. Database writes are transactional, and staged files are removed on failure. Exports remain in the OS cache to allow receiving applications to finish reading shared URIs.

Native PDF dependencies require a new Android/iOS development or release build. Expo Go and previously built application binaries cannot load the new native viewer. PDF integration uses `react-native-pdf`, `react-native-blob-util`, and their Expo configuration plugins. Physical-device rendering and native builds must be verified separately from TypeScript and automated tests.
