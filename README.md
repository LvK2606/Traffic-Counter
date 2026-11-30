# Traffic Counter AI — v0.1.4 / Phase 1

Local-first survey workstation. React + TypeScript + Vite, native HTML video and SVG geometry editor. No AI counts yet, no uploaded company footage, no backend.

## Run
Node 22: npm install; npm run dev. npm test; npm run build; npm run preview.
For browser QA, generate the synthetic WebM fixture using the ffmpeg command in .github/workflows/phase1.yml, install Playwright Chromium and run npm run e2e.

## Implemented scope
- Local video selection (multiple files), metadata, playback, seek, independent playback speed.
- Two-point counting lines with direction labels; polygon regions for main road, branch, inclusion, exclusion, merge and split.
- Normalized geometry, local camera profiles, JSON import/export.
- Manual camera timestamp and file speed calibration; survey range mapping and assisted local clock OCR.
- Responsive workspace; empty TTS results until actual AI exists.

## QA status
Implementation candidate only. CI and browser tests must be confirmed by actual runs. Synthetic fixture is for UI/geometry only, never accuracy. RV00092 real-video test, company classification rules, ground truth, and physical mobile device checks are pending. No phase advancement before acceptance.

## Data and limits
Video is read via object URL and is not uploaded. Camera configuration is saved locally, not video. Switching video resets the time calibration. Browser codec support varies. Queue is file navigation, not an AI processing queue. Native video used for Phase 1; frame extraction/worker inference in Phase 2. Drawing stores direction text, not yet an executable crossing rule. No claim of 99% accuracy. Do not commit company video or labels without permission.

## v0.1.2 Android file picker
Default native input has no accept or multiple filters; optional media-library input preserves multi-file selection. File names, generic MIME types, empty files and decoder errors are handled locally. OS file-provider visibility is outside the site's control. Physical Android verification remains pending.

## v0.1.3
Filename metadata is a provisional estimate (minute precision); explicit seconds field and quarter-hour slots. OCR reads the lower-left crop of the current paused frame using self-hosted Tesseract.js assets, with user confirmation. No automatic claim of OCR accuracy; no video sent to servers. OCR requires compatible camera layout and an initial download of static model assets.

## v0.1.4
Survey start/end use native time-only controls. Dates are resolved from the calibrated video clock and displayed beside each field. For footage spanning midnight, the earliest valid occurrence is used, with the end resolved relative to the start. Out-of-range inputs remain invalid. For recordings spanning multiple days, use the dated quarter-hour list to choose a later occurrence. No device calendar dependency.
