# MedEval-50 — Showcase Website

Static portfolio site for Siddhesh Gengaje's AI Drug-Answer Evaluation Set.
No build step, no server, no images — CSS/SVG only. Ready for GitHub Pages.

## Files

- `index.html` — the whole page (hero, what-it-is, pipeline, examples, methodology, about)
- `styles.css` — dark clinical-dashboard theme (deep navy, teal accent)
- `script.js` — scroll-reveal, count-up stats, animated score bars, example category filter

## Publishing (parent's job)

1. Create a repo on GitHub (e.g. `medeval-50`) and push this `website/` folder's contents to the repo root (or a `docs/` folder).
2. Repo → Settings → Pages → Source: Deploy from a branch → branch `main`, folder `/` (or `/docs`).
3. Site goes live at `https://<username>.github.io/medeval-50/` — free, no cost.

## Placeholders — replace when real scores arrive

The evaluation set is still being built and the models have not been scored yet.
Every placeholder below is visibly labelled "pending" or "example" on the page, so
nothing fake is presented as real. Replace in `index.html`:

| Token / element | Location | Replace with |
|---|---|---|
| `{{GEMINI_SCORE}}` | `#score-gemini` (hero, currently `&mdash;`) | Gemini overall score, e.g. `4.12` |
| `{{GPT_SCORE}}` | `#score-gpt` (hero, currently `&mdash;`) | GPT overall score, e.g. `3.98` |
| `{{WINNER}}` | `#winner-text` (hero note, currently "scoring in progress") | e.g. "Gemini leads by 0.14" |
| `{{DATE_SCORED}}` | `#date-scored` (hero note, currently "date pending") | e.g. "Scored 24 Dec 2026" |
| `{{CRITICAL_ERRORS_GEMINI}}` | `#crit-gemini` (methodology, currently "pending") | Count, e.g. `2` |
| `{{CRITICAL_ERRORS_GPT}}` | `#crit-gpt` (methodology, currently "pending") | Count, e.g. `5` |
| Example cards (3) | `#examples` section | Replace all three placeholder questions/answers/scores with real set questions and real model scores. Remove the `demo` class from `.ex-score` spans and the "EXAMPLE DATA" tag when real data is in. |
| CV link | `#cv-link` in `#about` (currently `href="#"`) | Link to the hosted CV PDF (e.g. `Siddhesh-Gengaje-CV.pdf` in the repo) and change the button text to "Download CV". |

When filling scores in, also remove the `pending-badge` spans next to the hero
scores and replace the "Results pending" text, and update the footer note if
all placeholders are resolved.

## Design choices

- **Dark, clinical-but-modern**: deep navy/ink background, teal accent, big tabular
  numbers — a medical dashboard, not a blog. Matches Sid's dark/moonlit taste.
- **60-second recruiter test**: hero states the project, the headline result, and
  the three proof points (set, rubric, blinded scoring) above the fold.
- **Honesty by design**: pending results show an em-dash plus an amber "Results
  pending" badge; example scores are badged "demo" and the whole examples section
  carries an "EXAMPLE DATA — NOT REAL RESULTS" tag.
- **Motion**: count-up on the real project numbers (50 / 6 / 2 / 1), an animated
  dot travelling the pipeline, score bars that fill on scroll, scroll-reveal on
  sections. All disabled under `prefers-reduced-motion`.
- **Interactive**: category filter on the example cards (All / Dosing / Interactions /
  Pregnancy). Hover states on cards and buttons.
- **Mobile-first**: single column under 640px, pipeline stacks vertically, sticky nav
  collapses to logo only.
