# claude_code-workspace-dashboard (CCWD)

> A local dashboard to manage your Claude Code workspace at a glance

[![License: MIT](https://img.shields.io/badge/License-MIT-violet.svg)](./LICENSE)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite)](https://vitejs.dev)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Installation & Usage](#installation--usage)
- [Beginner's Guide](#beginners-guide)
- [Folder Structure](#folder-structure)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [Important Notes](#important-notes)

---

## Overview

CCWD is a local web dashboard for individuals or teams using **Claude Code CLI**.

It lets you visually inspect and manage installed hooks, plugins, skills, agents, and configuration files, while monitoring the real-time state of your development environment.

**Runs entirely on your local machine — no data is sent externally.**

---

## Features

| Tab | Description |
|-----|-------------|
| 🖥 Monitor | Claude CLI version detection, active session list, remote device management |
| 🪝 Hooks | hooks.json events list, command & description display, add/delete |
| 🔌 Plugins | Installed plugin list with version and scope |
| ⚙️ Settings | Visual summary of settings.json + direct JSON editing and saving |
| 🗺 Capabilities | Full list of agents, skills, connectors, hooks, plugins with flow diagrams |
| 📖 Guide | 10 CLAUDE.md template generators (basic, security, TDD, React, API, vibe-coding, etc.) |
| 🏆 Harness | Claude Code setup quality score (7 items, 100 points) |

---

## Installation & Usage

### Prerequisites

- [Node.js 18+](https://nodejs.org) installed
- [Claude Code CLI](https://claude.ai/code) installed (for reading config files)

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/[username]/claude_code-workspace-dashboard.git
cd claude_code-workspace-dashboard

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open `http://localhost:5173` in your browser (auto-increments port to 5174, 5175 if in use).

### Build (static files)

```bash
npm run build
# Static files generated in dist/
```

---

## Beginner's Guide

> No coding experience required. Just follow these steps.

### Step 1 — Install Node.js

1. Go to [nodejs.org](https://nodejs.org)
2. Click the **LTS** download button
3. Run the installer and click "Next" through the prompts
4. Done

### Step 2 — Download this project

1. Click the green **Code** button at the top of this page
2. Click **Download ZIP**
3. Extract the ZIP file (e.g., to your Desktop)

### Step 3 — Open a terminal

- **Windows**: Start menu → search "cmd" → open Command Prompt
- **Mac**: Spotlight (⌘+Space) → search "Terminal" → open

### Step 4 — Navigate to the project folder

```
cd [path to extracted folder]
```

Example (Windows, extracted to Desktop):
```
cd C:\Users\YourName\Desktop\claude_code-workspace-dashboard
```

### Step 5 — Install and run

```
npm install
npm run dev
```

`npm install` only needs to be run once.

### Step 6 — Open in browser

When you see `http://localhost:5173` in the terminal, enter that address in your browser.

> **To stop the program**: Press `Ctrl + C` in the terminal

---

## Folder Structure

```
claude_code-workspace-dashboard/
├── src/
│   ├── App.jsx          # Full dashboard UI (7 tabs + all components)
│   └── main.jsx         # React entry point
├── index.html           # HTML entry point + global styles
├── vite.config.js       # Vite config + local filesystem API middleware
├── package.json         # Project info and dependencies
├── .gitignore           # Git exclusion list
├── LICENSE              # MIT License (SoDam AI Studio)
├── README.md            # Korean documentation
├── README.en.md         # English documentation (this file)
└── .PRD/                # Planning documents (PRD, data models, phase plans)
```

---

## Environment Variables

**This project requires no environment variables.**

It reads Claude Code configuration files directly from `~/.claude/` on your local machine.
No API keys or external service connections needed.

---

## Deployment

### ⭐ Highly Recommended: Vercel

> Deploy in 5 minutes with just a GitHub connection — no coding knowledge needed.

1. Sign up at [vercel.com](https://vercel.com) (log in with GitHub)
2. Click **Add New Project**
3. Select the `claude_code-workspace-dashboard` repository
4. Framework Preset: **Vite** (auto-detected)
5. Click **Deploy**

After deployment, access via `https://[project-name].vercel.app`.

**Why Vercel:**
- Free plan is sufficient
- Auto-redeploys when you push to GitHub
- HTTPS included automatically
- Global CDN for fast access

> ⚠️ **Important**: The deployed web version cannot read your local Claude Code config files (`~/.claude/`).
> **For actual use (viewing/managing your config), always run locally with `npm run dev`.**
> Vercel deployment is for UI preview or team sharing only.

### Local Use (Recommended for actual use)

```bash
npm run dev
# http://localhost:5173
```

### Static Serving After Build

```bash
npm run build
npx serve dist
```

---

## Important Notes

1. **Local-only app**: Reads and writes files in `~/.claude/`. Most features won't work when hosted on a remote server.

2. **Auto-backup on save**: The settings tab automatically backs up your existing file before saving. Still recommended to keep your own backups for critical configs.

3. **Session termination**: The "Terminate" button in the Monitor tab force-kills actual Node.js processes. Use carefully — it may affect active Claude Code sessions.

4. **Windows session paths**: On Windows, active session workspace paths may show as "(Unknown)". This is a known limitation of Windows process detection, not an error.

5. **Refreshing data**: Use the refresh button in each tab or reload the browser to get the latest data.

---

## Tech Stack

- **React 19** — UI components
- **Vite 6** — Dev server + build tool
- **Node.js** — Local filesystem API (Vite custom middleware)
- **Pretendard** — Korean-optimized web font

---

## License

[MIT License](./LICENSE) © 2026 SoDam AI Studio

---

*Korean documentation: [README.md](./README.md)*
