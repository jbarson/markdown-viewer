# 🚀 Dynamic Markdown Viewer & Live Workspace

Welcome to your **real-time dynamic Markdown viewer**! Any changes made to local files on disk or in the editor will render **instantly**.

> [!NOTE]
> **Live Disk Sync Active**: When running the server, edit this file in your favorite text editor (VS Code, Obsidian, Neovim, Zed) and watch this preview update automatically!

---

## 📊 Features Overview

- ⚡ **Instant Live Updates**: Automatic WebSocket connection to local file system watcher
- 📁 **File System Access API**: Direct local file reading & live watching right from your browser
- 🎨 **Multiple Themes**: Modern Dark, Clean Light, Cyberpunk, and Sepia
- 📐 **Math & LaTeX**: Inline and display equation rendering via KaTeX
- 🧬 **Mermaid Diagrams**: Sequence diagrams, flowcharts, class diagrams & gantt charts
- 📂 **Auto Table of Contents**: Dynamic outline navigation panel
- 📄 **Export Ready**: Save as HTML, PDF, or raw Markdown

---

## 🧮 Mathematics with KaTeX

Render complex mathematical expressions effortlessly:

Inline equation: $E = mc^2$ and Euler's identity $e^{i\pi} + 1 = 0$

Display equations:

$$
\int_{-\infty}^{\infty} e^{-x^2} dx = \sqrt{\pi}
$$

$$
\mathbf{J} = \begin{bmatrix}
\frac{\partial f_1}{\partial x_1} & \frac{\partial f_1}{\partial x_2} \\
\frac{\partial f_2}{\partial x_1} & \frac{\partial f_2}{\partial x_2}
\end{bmatrix}
$$

---

## 🧬 Mermaid Diagram Examples

### System Architecture Flowchart

```mermaid
graph TD
    A[Local Markdown File] -->|File Save Event| B(Chokidar Watcher)
    B -->|WebSocket Push| C[Dynamic Viewer Client]
    C -->|Marked Parser| D[DOMPurify & KaTeX]
    D -->|Render Output| E[Live Preview Display]
```

### Gantt Project Schedule

```mermaid
gantt
    title Markdown Viewer Development
    dateFormat  YYYY-MM-DD
    section Backend
    Express Server setup :done, a1, 2026-08-01, 2d
    WebSocket Watcher    :active, a2, after a1, 3d
    section Frontend
    UI Design & CSS      :done, b1, 2026-08-02, 3d
    Live Sync & Math     :active, b2, after b1, 4d
```

```mermaid
sequenceDiagram
    autonumber
    actor User as Developer
    participant Editor as VS Code / Vim
    participant Server as Node.js Watcher
    participant Browser as Dynamic Viewer
    
    User->>Editor: Save file.md
    Editor->>Server: File System Event
    Server->>Browser: WebSocket: 'file-update'
    Browser->>Browser: Re-render Markdown & Diagrams
    Browser-->>User: Visual Update Instantaneous!
```

---

## 💻 Syntax Highlighting

```javascript
// Dynamic File Watcher Client Connection
const socket = new WebSocket(`ws://${location.host}/ws`);

socket.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'update') {
    renderMarkdown(data.content);
    updateDocumentStats(data.content);
    console.log(`Updated from file: ${data.filename}`);
  }
});
```

```python
import time
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

class MarkdownHandler(FileSystemEventHandler):
    def on_modified(self, event):
        if event.src_path.endswith('.md'):
            print(f"File {event.src_path} modified! Triggering live reload...")
```

---

## 📋 Interactive Task Checklist

- [x] Set up WebSocket server & chokidar watcher
- [x] Configure Marked.js GFM parser
- [x] Add Mermaid diagram support
- [x] Integrate KaTeX math formatting
- [x] Implement synchronized scrolling
- [ ] Add custom CSS customizers

---

## 🗂️ Data Table

| Feature | Dynamic Viewer | Native Browsers | Basic Editors |
| :--- | :---: | :---: | :---: |
| **Live File Watch** | ✅ Instant (WS/FS) | ❌ Manual Refresh | ⚠️ Limited |
| **Mermaid Support** | ✅ Built-in | ❌ No | ⚠️ Plugin |
| **KaTeX Math** | ✅ Full | ❌ No | ⚠️ Extension |
| **Export PDF/HTML**| ✅ One-click | ❌ No | ⚠️ Partial |

---

> Built with ❤️ for fast, beautiful, and efficient Markdown workflows.
