<div align="center">

# ✅ TaskFlow

**A fast, good-looking Kanban board built with modern Angular: signals, standalone components and CDK drag-and-drop.**

[![Deploy](https://github.com/irtaza173/TaskFlow-Angular/actions/workflows/deploy.yml/badge.svg)](https://github.com/irtaza173/TaskFlow-Angular/actions/workflows/deploy.yml)
![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Signals](https://img.shields.io/badge/state-Signals-DD0031)
![License](https://img.shields.io/badge/license-MIT-green)

### [▶ Live demo](https://irtaza173.github.io/TaskFlow-Angular/)

<img src="docs/screenshot.png" alt="TaskFlow board" width="100%" />

</div>

## ✨ Features

- **Drag and drop** between and within columns (Angular CDK), with animated placeholders
- **Create and edit** tasks in an accessible native `<dialog>`: title, description, priority, due date and tags
- **Search plus priority and tag filters**; drag-and-drop stays correct while filters hide cards
- **Due-date cues:** due soon (amber) and overdue (red), plus overdue and completion stats in the header
- **Sort a column by priority**, then by due date
- **Persistent:** the board is saved to `localStorage` automatically
- **Responsive** dark UI with glassy columns

## 🧠 How it's built

| Concept | Where |
|---|---|
| **Signal store**: one `signal<Board>` as the source of truth, `computed` views for filtered columns, tags and stats, and an `effect` for persistence | [`board.store.ts`](src/app/board.store.ts) |
| **Id-based moves**: `move(id, toColumn, beforeId)` instead of array indexes, so filtered drag-and-drop never puts cards in the wrong slot | `BoardStore.move` |
| **Signal inputs and outputs** (`input.required`, `output`) and **built-in control flow** (`@for`, `@if`, `@empty`) | [`task-card.ts`](src/app/task-card.ts) |
| **Standalone components**: no NgModules, and a zoneless-ready app config | [`app.ts`](src/app/app.ts) |
| **Native `<dialog>`** for focus trapping and Esc handling with no extra library | [`task-dialog.ts`](src/app/task-dialog.ts) |

## 🚀 Run locally

```bash
npm install
npm start        # http://localhost:4200
npm run build
```

Every push to `main` is built and deployed to GitHub Pages by [`deploy.yml`](.github/workflows/deploy.yml).

## 📄 License

MIT © Irtaza Nadeem
