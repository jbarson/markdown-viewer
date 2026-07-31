# 🚀 Dynamic Markdown Viewer

A fast, modern, aesthetic real-time **Markdown Viewer** that dynamically updates whenever local markdown files are edited on disk or in the split live editor.

![Dynamic Markdown Viewer](https://img.shields.io/badge/Live--Reload-Active-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

---

## ✨ Features

- ⚡ **Instant Live File Reload**: Uses Node.js + Express + WebSocket + Chokidar to automatically push updates to the browser whenever your markdown file changes on disk (in VS Code, Obsidian, Vim, Zed, etc.).
- 📂 **Browser File System Access API**: Direct local file open & live disk polling directly inside the browser.
- 🎨 **Multiple Themes**: Modern Dark, Clean Light, Cyberpunk Neon, and Sepia mode.
- 📐 **Math & LaTeX**: Native equation rendering powered by KaTeX ($inline$ and $$display$$).
- 🧬 **Mermaid Diagrams**: Support for flowcharts, sequence diagrams, state diagrams, and gantt charts.
- 📂 **Dynamic Outline (TOC)**: Auto-generated table of contents sidebar that highlights and jumps to headings.
- 🔄 **Synchronized Scrolling**: Smooth dual-pane synchronized scrolling between editor and preview.
- 📄 **Export Suite**: Export to PDF, clean standalone HTML file, copy HTML, or download Markdown.
- 📱 **Flexible View Modes**: Toggle Split View (50/50), Preview Only, or Editor Only with draggable split resizer.

---

## 🛠️ Quick Start

### 1. Run the Live Watcher Server

From this directory (`/Users/jon/Projects/markdown-viewer`):

```bash
# Start watching default sample.md file
npm start

# Or specify a target markdown file to watch
node server.js /path/to/your-file.md
```

Then open your browser to:
👉 **`http://localhost:3000`**

### 2. Live Disk Updating in Action

1. Keep the browser window open at `http://localhost:3000`.
2. Edit `sample.md` (or your target `.md` file) in VS Code, Neovim, or any text editor.
3. Save the file — the browser preview updates **instantly** without a page refresh!

---

## 💻 Tech Stack

- **Server**: Node.js, Express, WebSocket (`ws`), Chokidar file watcher
- **Client**: Vanilla HTML5/CSS3, JavaScript (ES6+)
- **Parser**: Marked.js (GFM) + DOMPurify (Sanitization)
- **Highlighter**: Highlight.js
- **Math**: KaTeX
- **Diagrams**: Mermaid.js
