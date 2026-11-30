# Phase 2 v0.2.0-dev — NOT ACCEPTED
Baseline YOLOX-S official ONNX mirrored by Heliosoph, SHA-256 pinned. Official demo uses OpenCV BGR, raw 0–255, upper-left letterbox, raw grid decode and objectness × class probability. Source Apache-2.0; mirror claims Apache-2.0 for weights, upstream checkpoint rights not independently resolved (issue #1915). No redistribution of weights by this repo; research only until resolved. COCO dataset individual image rights separate.
Sources: https://github.com/Megvii-BaseDetection/YOLOX/tree/main/demo/ONNXRuntime ; https://huggingface.co/Heliosoph/yolox-onnx ; https://onnxruntime.ai/docs/tutorials/web/ep-webgpu.html
RTMDet and RF-DETR remain comparison candidates. Tiled inference is experimental; assess far-lane recall on annotated RV00092 frames. No TTS mapping, counting or tracking. Browser seeks are samples, not guaranteed exact decoded frame indexes. JSON evidence includes sample times and boxes, not independent validation.
Vercel Hobby non-commercial only: https://vercel.com/legal/terms. Do not publish or upload RV00092 to GitHub/hosting.
Acceptance gates: regression CI, model hash and real inference, frame-level ground truth, far-lane recall comparison, device benchmark, real video and post-deploy checks. No accuracy claim until independent annotations.

## v0.2.1-dev — pending CI and RV00092
Evidence schema 2 adds requested and browser-reported timestamps, source dimensions, survey time (camera civil time, timezone-independent, without UTC suffix), inference metrics and optional final-frame PNG export. UI shows sampling rate relative to survey time; x6 at 30 samples/video second is 5 samples/survey second. Full and tiled public-photo inference tests are separate; neither measures far-lane recall on RV00092. No real survey video or frames are committed/uploaded. No Phase 3 until real-video validation.

## v0.2.2-dev
Local COCO observation summary and schema 1/2 evidence re-import, with duplicate-box diagnostics and regression tests. No user evidence uploaded or committed. Fix v0.2.1 E2E read path mismatch. No unique vehicle counts or TTS mapping; Phase 3 remains separate.
