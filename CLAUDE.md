# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

WeChat Mini Program (微信小程序) written in TypeScript. The WeChat DevTools IDE handles TypeScript compilation internally — there is no separate build/lint/test pipeline, no bundler, and no `npm start`/`npm test` scripts.

## Architecture

- **Pages use Component-style declarations** (`Component({…})`). Lifecycle hooks go in `lifetimes`, data/methods follow the standard Component shape.
- **Three pages** registered in `app.json`:
  - `pages/index/index` — input form: name, gender, calendar type (solar/lunar), date/time pickers, advanced options (true solar time, midnight boundary). On submit, calls `calculateBazi()` and navigates to result page.
  - `pages/result/result` — displays the Bazi chart: four pillars with ten gods, five elements analysis (bar chart), major cycles (大运), na-yin, AI prompt generator with copy-to-clipboard, save/share buttons.
  - `pages/logs/logs` — legacy log display.
- **`utils/bazi.ts`** — core Bazi (八字) calculation engine: solar term lookup, year/month/day/hour pillar computation, ten gods (十神), five elements (五行) analysis, major cycles (大运), AI prompt generation. Result is passed between pages via `getApp().baziResult`.
- **`utils/util.ts`** — legacy helpers (`formatTime`).
- **`typings/`** — WeChat API type declarations plus `IAppOption` extension.

## Key configuration

| File | Purpose |
|---|---|
| `project.config.json` | DevTools project config: miniprogram root, compiler plugins, Skyline render, lib version (`trial`) |
| `project.private.config.json` | Local overrides (hot reload, libVersion `3.16.1`, urlCheck). Git-ignored by convention |
| `tsconfig.json` | Strict mode, ES2020 target, CommonJS modules, type roots in `./typings` |
| `app.json` | Page registry, window styling, Skyline (`glass-easel` component framework), lazy code loading |
| `app.ts` | App entry: initializes logs in storage, calls `wx.login` |

## Rendering stack

- **Skyline** render engine is enabled (`skylineRenderEnable: true`) with `glass-easel` component framework — a newer, higher-performance pipeline vs the legacy WebView renderer.
- Base library: `trial` (project.config) / `3.16.1` (private config override).

## MCP (Model Context Protocol)

This project has `weapp-agent-mcp` configured in `.claude/settings.json`. It connects to WeChat DevTools' automation port (`ws://localhost:9420`) to provide tools like `mp_screenshot`, `page_snapshot`, and `element_tap`. DevTools must have the service port enabled (Settings → Security → Service Port).
