# v7 changes and verification
## Done
- Focus Center: edit duration, start, pause, resume, stop, reset in place; survives refresh and navigation; a finished session is recorded once.
- Progress page: skill level editing, To learn > Developing > Developed. A developed skill joins profile skills, so matching uses it.
- Opportunity cards limited to 320px so 295px-wide pictures are not stretched.

## Tested (headless Chromium, 1366 / 820 / 390px)
Timer set, pause hold, edit while running, reload, stop, single completion. Skill start, develop, level change after reload.
All pages: page errors, horizontal overflow, image upscaling above 15%.

## PRO comparison
Based on its README and AUDIT: it holds the original matching and eligibility rules (already in this project) and lists goals, tasks and history as basic.
Its code and data were not compared record by record.

## Not done or not verified
Page-by-page visual review and screenshots, image cropping review, the other requested reports, Safari, Firefox, real devices, screen readers.
"Developed" is set by the user; it is not verified by an assessment.
