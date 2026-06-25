# Museum Desk Agent Handoff

This document is for the next coding agent who continues work on Museum Desk. Read it before changing code. The user cares strongly that this behaves like a real Obsidian interface, not a static Markdown mockup.

## Project Snapshot

- Project: `obsidian-museum-desk`
- Current version: `1.0.1`
- Plugin ID: `museum-desk`
- Repo remote: `https://github.com/uan-iel/obsidian-museum-desk.git`
- Local repo path during this handoff: `/Users/m3max/Library/Containers/com.tencent.xinWeChat/Data/Documents/xwechat_files/wxid_r5fop4mlgmbp32_b2c5/temp/drag/ob-style`
- User vault path used for live install: `/Users/m3max/Documents/Obisidian notes`
- Installed plugin path: `/Users/m3max/Documents/Obisidian notes/.obsidian/plugins/museum-desk`

## User Intent And Product Direction

The user wants Obsidian to open into a museum-like dark command desk, with real interaction everywhere. They rejected static dashboard notes and image-only previews. The core design language is:

- Dark museum desk, serif/Songti-like typography, warm brown/gold accents.
- Frosted cards, subtle texture, low-contrast outlines, replaceable background images.
- Desktop-first, wide horizontal dashboard layout.
- Every panel should either show real data or be an obvious editable input.
- Existing `Tasks` and `Calendar` plugin behavior must remain untouched. Style and read task text, but do not mutate their data model except checking a task done in the user's Markdown task line.

## Main Architecture

The plugin is a TypeScript Obsidian community plugin built from `main.ts` into `main.js` with esbuild.

Important files:

- `main.ts`: all plugin logic, views, data helpers, modals.
- `styles.css`: global theme styles plus dashboard-specific layouts.
- `manifest.json`: Obsidian plugin metadata.
- `package.json`: scripts and version.
- `versions.json`: Obsidian community-plugin compatibility map.
- `defaults/data.json`: default plugin settings copied by installer.
- `defaults/assets/*.jpg`: default background images.
- `scripts/install-to-vault.sh`: copies built plugin and defaults into a vault.
- `templates/*.md`: legacy/reference page templates. Do not treat these as the main dashboard implementation, and do not copy them into the user's vault unless explicitly requested.

The real dashboards are Obsidian `ItemView` classes:

- `MuseumDeskHomeView`
- `MuseumDeskHealthView`

View type constants:

- `museum-desk-home-view`
- `museum-desk-health-view`

## Build And Verification

Use:

```bash
npm run check
npm run build
```

After building, install into the user's current vault with:

```bash
cp main.js styles.css manifest.json "/Users/m3max/Documents/Obisidian notes/.obsidian/plugins/museum-desk/"
```

For default config/assets in a clean vault, use:

```bash
./scripts/install-to-vault.sh "/absolute/path/to/vault"
```

If `main.ts` behavior changes, Obsidian usually needs plugin reload or app restart. CSS changes often hot-reload, but do not rely on that when validating interaction.

## Home Dashboard Behavior

`MuseumDeskHomeView` is the primary command desk. It auto-opens on layout ready when `settings.autoOpenHome` is true.

Key panels:

- Hero/date panel with interactive `日 / 周 / 月 / 年` buttons.
- Study usage timer showing days/hours/minutes/seconds since `installDate`.
- Focus timer with start/pause and daily persistence in `focusSecondsByDate`.
- Navigation cards for English, knowledge, capture, work, tasks, mood, health.
- Daily words editor backed by `学习记录/英语学习/单词本/YYYY-MM-DD.md`.
- Tasks panel reading Markdown task lines with due/scheduled/recurring markers.
- Capture panel appending to `Museum Desk/Inbox.md`.
- Mood panel appending emoji lines to `Museum Desk/Mood Log.md`.
- Health habits panel with editable habit names and checkins.
- Work progress ring based on today's completed tasks divided by today's total tasks.
- Four heatmap panels.

Critical navigation behavior:

- English, knowledge, and capture should open folders for browsing, not code pages.
- Health tracking must not replace the home dashboard. `activateHealthView()` should create a right-side split with `getLeaf("split", "vertical")` when the health view is not already open, and reveal the existing health view when it is.
- Mood should open `Museum Desk/Mood Log.md` or a future real mood view. Do not point it back to `Museum Desk/Pages/60 Mood Room.md`; that was a legacy Markdown template and confused the user.

## Health Dashboard Behavior

`MuseumDeskHealthView` is a second real interactive Obsidian view.

It includes:

- Hero card with replaceable background, defaulting to home hero image.
- View switch card with `今日 / 本周 / 本月`, replaceable background via `cardImages.healthTabs`, defaulting to `Museum Desk/Assets/study-rain-street.jpg`.
- Three metric cards: sleep, calories, exercise.
- Period recording and prediction module.
- Sleep line chart with 8-hour target line.
- Exercise bar chart plus add-exercise modal.
- Food ledger plus add-food modal.
- Mood reason editor synced with home mood emoji log.
- Monthly period/mood correlation chart shown in month view.
- Recap card with copy-to-clipboard and append-to-health-note actions.

Health view CSS must preserve scrollability. The user manually verified scroll after these rules were added:

- `body.museum-desk-enabled .workspace-leaf-content[data-type="museum-desk-health-view"] .view-content`
- `body.museum-desk-enabled .workspace-leaf-content.museum-health-view .view-content`

These rules force `height: 100%`, `display: block !important`, and `overflow-y: auto !important`.

## Health Data Storage

All health data is stored in date-named notes under:

```text
Museum Desk/Health/YYYY-MM-DD.md
```

Frontmatter keys:

- `sleep_hours`
- `food_calories`
- `exercise_minutes`
- `period_start`
- `period_duration_days`
- `period_phase`

Body sections:

```markdown
## 饮食记录
- HH:mm | 食物描述 | 350 kcal

## 运动记录
- 运动类型 | 30 分钟 | 备注

## 情绪原因
自由文本

## 经期症状
自由文本
```

Do not replace this with an opaque database. The user explicitly wants local daily notes that can be read and edited by humans.

## Period Prediction Logic

Implemented in `computePeriodState(date)`.

Current logic:

- Read period records from frontmatter in `Museum Desk/Health/*.md`.
- A record has `period_start` and `period_duration_days`.
- `end = start + duration - 1`.
- If at least two records exist, predict next start by the interval between the latest two recorded start dates.
- If only one exists, use a 28-day fallback.
- Date inside start/end: `经期中第 N 天`.
- End + 1 to +4: `经期后`.
- End + 5 to +14: `排卵期`, with end + 10 as `排卵日`.
- End + 15 to before next start: `黄体期`.
- At or after next predicted start: `经期前`.

When changing this, keep the user's specified model unless asked otherwise.

## Settings And Background Images

Settings interface: `MuseumDeskSettings`.

Main image fields:

- `heroImage`
- `studyImage`
- `focusImage`

Per-card image map:

- `cardImages.healthHero`
- `cardImages.healthTabs`

Use vault-relative paths when possible, for example:

```text
Museum Desk/Assets/study-rain-street.jpg
```

Avoid relying on temporary WeChat image paths, absolute system paths, or `obsidian://` URLs.

## Known User Preferences

- The user dislikes purple/default Obsidian link colors bleeding into the dashboard.
- They want a Songti/Fangsong-like feel, not generic sans UI.
- They expect changes to be installed into their actual vault, not merely built in the repo.
- They want visual verification when possible and dislike claims that something was verified if it was not.
- They prefer direct implementation over abstract planning once direction is clear.
- The phrase "open Obsidian and it just looks like this" means real plugin views/theme, not a Markdown file with links.

## Git And Release Workflow

Before pushing:

```bash
npm run check
npm run build
git status --short
git add ...
git commit -m "..."
git push origin main
```

For releases:

- Bump `package.json`, `package-lock.json`, `manifest.json`, and `versions.json`.
- Rebuild so `main.js` matches `main.ts`.
- Update `README.md` if user-facing behavior changed.
- Keep `defaults/data.json` in sync with default background behavior.

## Current 1.0.1 Changes

Version `1.0.1` includes:

- Health dashboard as a separate real Obsidian view.
- Homepage health button opens health view in a right-side split instead of replacing home.
- Health dashboard scroll fixes.
- Health view `今日 / 本周 / 本月` card now has its own replaceable background.
- Default `healthTabs` background points to `Museum Desk/Assets/study-rain-street.jpg`.
- Homepage date panel has interactive day/week/month/year display.
- Mood/work progress charts were removed from the home dashboard cards per user request.

## Cautions For Future Agents

- Do not turn dashboards back into Markdown template pages.
- Do not overwrite user vault data without reading it first.
- Do not use destructive git commands.
- Do not break Tasks syntax. Task filtering is regex-based in this plugin, but Tasks remains the source of user task semantics.
- When making UI changes, check both source repo and installed plugin directory.
- If you change `main.ts`, remember `main.js` is the actual file Obsidian loads.
