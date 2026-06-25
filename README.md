# Museum Desk

Museum Desk is an Obsidian plugin/theme hybrid that turns the app into a dark museum-style command desk for study, writing, notes, tasks, mood tracking, and health habits.

Version: `1.0.1`

## What You Get

- A real interactive Obsidian home view, not a fake dashboard note
- A separate interactive health tracking dashboard opened beside the home dashboard
- A full dark visual theme across the app
- Built-in support for `Tasks` and visual compatibility with `Calendar`
- Three default hero background images included
- Replaceable background images for the home hero cards and health dashboard cards
- A starter vault layout for:
  - `学习记录`
  - `学习记录/英语学习`
  - `学习记录/英语学习/单词本`
  - `工作记录`
  - `Museum Desk`
- One install script that copies the plugin, default config, assets, and starter notes into a vault

## Open-And-Use Install

1. Clone this repo.
2. Install dependencies and build:

```bash
npm install
npm run build
```

3. Run the install script with your Obsidian vault path:

```bash
./scripts/install-to-vault.sh "/absolute/path/to/your/vault"
```

4. Open Obsidian and enable `Museum Desk` in Community Plugins.

The script will:

- copy `manifest.json`, `main.js`, `styles.css`
- copy default plugin data to `.obsidian/plugins/museum-desk/data.json`
- copy default images to `Museum Desk/Assets/`
- create starter folders and starter notes if they do not exist

## Default Background Images

Museum Desk ships with three default images:

- `Museum Desk/Assets/hero-rain-paris.jpg`
- `Museum Desk/Assets/study-rain-street.jpg`
- `Museum Desk/Assets/focus-vatican-dusk.jpg`

These are pre-wired in the default `data.json`, so a fresh install already has visible backgrounds.

## Change Background Images

Use vault-relative paths, not system temp paths and not `obsidian://open/...`.

Good:

```text
Museum Desk/Assets/my-hero.jpg
```

Bad:

```text
/Users/you/Downloads/pic.jpg
obsidian://open?vault=...
```

Change them in:

`Settings -> Community Plugins -> Museum Desk`

Fields:

- `今日焦点图片`
- `学习追踪图片`
- `专注卡图片`

## Included Starter Structure

The install script creates these notes when missing:

- `学习记录/学习记录主页.md`
- `学习记录/英语学习/英语学习主页.md`
- `工作记录/工作记录主页.md`
- `Museum Desk/Inbox.md`
- `Museum Desk/Mood Log.md`

The `templates/` folder remains in the plugin package only as optional reference material. The real dashboards are plugin views, not Markdown pages, so the installer no longer copies template pages into your vault.

## Development

```bash
npm run check
npm run build
```

## Agent Handoff

Future maintainers should read:

`docs/AGENT_HANDOFF.md`

## Compatibility

- Desktop-first
- Obsidian `>= 1.5.0`
- Designed to work alongside `Tasks`
- Styled to coexist with `Calendar`
