# Project memory

## Product intent & audience

- Browser-based **Data Cleaning & Visualization Studio** (Vite + React + TS): load/paste/upload CSV, clean it interactively, visualize, save/export.
- Recreates a Pandas-style workflow in the browser (web preview can't run Python); learning/portfolio-oriented audience practicing data preprocessing and storytelling.
- Ships with a deliberately messy sample sales dataset (missing values, duplicates, inconsistent casing, "$24.99" currency strings, 100x price outlier) so features are demoable immediately.

## Brand personality & voice

- Tool-like, educational, approachable: explains *what* a cleaning step does and why (e.g., 1.5×IQR outlier rule).
- Encourages guided exploration ("try this, then check that") — feature copy doubles as a mini tutorial.

## Visual design & UX direction

- Spreadsheet-style data table with red highlighting on missing cells for instant quality scanning.
- Stat scorecards (missing cells, duplicate rows, outliers) + per-column missing-values bars and box plots for diagnostics.
- One-click cleaning actions; every step tracked in an **undo-able pipeline history** — workflow linearity matters.
- Visualization dashboard: category frequency bars, histograms (outliers colored red), scatter with selectable X/Y axes, stat cards (mean, min/max, outlier counts).
- Core tabs: data load, Clean, Visualize; plus save/reopen and CSV export.

## Decisions, constraints & rationale

- Stack per `.bolt/prompt`: JSX, Tailwind, lucide-react icons, `@/` alias; no extra UI/icon packages.
- **Supabase persistence**: datasets save to a database table and can be reopened later; no raw credentials/tokens belong in code or memory.
- Custom data engine module handles CSV parsing, type detection, quality stats, and cleaning ops (drop rows, remove duplicates, fill mean/median/mode/custom, clip outliers, standardize text casing, rename columns).
- Cleaning ops operate on typed values — currency strings like "$24.99" are parsed to numbers during preprocessing.
- Build/typecheck verified clean before delivery.

## Open questions & assumptions

- Sample dataset is sales-themed; user's real datasets may have different schemas — column-type auto-detection is assumed sufficient.
- Assumed CSV-only input (no Excel/JSON upload yet).
- Undo history is in-session only; persistence stores final dataset state, not the pipeline steps — could be a future enhancement.
- Dashboard interactivity beyond axis selection (filters, joins, multiple charts) not yet explored.