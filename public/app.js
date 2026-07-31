/* ==========================================================================
   DYNAMIC MARKDOWN VIEWER - APPLICATION LOGIC
   ========================================================================== */

(function () {
  'use strict';

  // State Management
  const state = {
    content: '',
    filename: 'sample.md',
    filepath: '',
    activeFileHandle: null,
    filePollInterval: null,
    lastFileModified: 0,
    ws: null,
    wsConnected: false,
    viewMode: 'split', // 'split', 'preview', 'editor'
    theme: localStorage.getItem('md_theme') || 'dark',
    renderDebounceTimer: null,
    isSyncScrolling: false,
    editorScrollFraction: 0
  };

  // DOM Elements
  const elements = {
    editor: document.getElementById('editor'),
    previewContent: document.getElementById('previewContent'),
    previewContainer: document.getElementById('previewContainer'),
    workspace: document.getElementById('workspace'),
    editorPanel: document.getElementById('editorPanel'),
    previewPanel: document.getElementById('previewPanel'),
    splitHandle: document.getElementById('splitHandle'),
    outlineSidebar: document.getElementById('outlineSidebar'),
    outlineTree: document.getElementById('outlineTree'),
    
    // Header controls
    liveSyncStatus: document.getElementById('liveSyncStatus'),
    statusLabel: document.getElementById('statusLabel'),
    fileNameDisplay: document.getElementById('fileNameDisplay'),
    btnOpenFile: document.getElementById('btnOpenFile'),
    btnToggleOutline: document.getElementById('btnToggleOutline'),
    btnCloseOutline: document.getElementById('btnCloseOutline'),
    viewModeControl: document.getElementById('viewModeControl'),
    sampleSelect: document.getElementById('sampleSelect'),
    themeSelect: document.getElementById('themeSelect'),
    btnExport: document.getElementById('btnExport'),
    exportMenu: document.getElementById('exportMenu'),
    
    // Export actions
    exportPdf: document.getElementById('exportPdf'),
    exportHtml: document.getElementById('exportHtml'),
    copyHtml: document.getElementById('copyHtml'),
    exportMd: document.getElementById('exportMd'),
    
    // Editor tools
    btnSaveDisk: document.getElementById('btnSaveDisk'),
    btnClearEditor: document.getElementById('btnClearEditor'),
    
    // Status bar
    watcherState: document.getElementById('watcherState'),
    lastUpdatedTime: document.getElementById('lastUpdatedTime'),
    statWords: document.getElementById('statWords'),
    statChars: document.getElementById('statChars'),
    statReading: document.getElementById('statReading')
  };

  // Preset Sample Files
  const SAMPLE_DOCS = {
    cheatsheet: `# 📝 Markdown Cheatsheet

## Text Formatting
*Italic*, **Bold**, ~~Strikethrough~~, \`Inline Code\`

## Headers
# H1 Header
## H2 Header
### H3 Header

## Lists
- Bullet item 1
- Bullet item 2
  - Sub-item A
  - Sub-item B

1. Numbered item 1
2. Numbered item 2

## Blockquotes
> "Markdown is a lightweight markup language with plain text formatting syntax."

## Code Block
\`\`\`javascript
function calculateFactorial(n) {
  if (n <= 1) return 1;
  return n * calculateFactorial(n - 1);
}
console.log(calculateFactorial(5)); // 120
\`\`\`

## Table
| Option | Description | Default |
| :--- | :--- | :--- |
| \`theme\` | Color theme | \`dark\` |
| \`syncScroll\` | Enable dual scroll | \`true\` |
`,
    technical: `# 🔬 Technical Specification & Mathematics

## System Overview
This module processes high-dimensional data vectors using **Gaussian Kernel Operations**.

## Mathematical Definitions

The normal distribution in 1D is defined as:

$$
f(x \mid \mu, \sigma^2) = \frac{1}{\sqrt{2\pi\sigma^2}} e^{-\frac{(x - \mu)^2}{2\sigma^2}}
$$

Convolution property:

$$
(f * g)(t) = \int_{-\infty}^{\infty} f(\tau) g(t - \tau) d\tau
$$

Matrix Eigenvalue Problem:

$$
\mathbf{A} \mathbf{v} = \lambda \mathbf{v} \implies (\mathbf{A} - \lambda \mathbf{I})\mathbf{v} = \mathbf{0}
$$
`,
    mermaid: `# 🧬 Diagrams & Flowcharts Showcase

## State Diagram
\`\`\`mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Processing : File Modified
    Processing --> Rendering : Parse Markdown
    Rendering --> Idle : Update DOM
\`\`\`

## Gantt Project Schedule
\`\`\`mermaid
gantt
    title Markdown Viewer Development
    dateFormat  YYYY-MM-DD
    section Backend
    Express Server setup :done, a1, 2026-08-01, 2d
    WebSocket Watcher    :active, a2, after a1, 3d
    section Frontend
    UI Design & CSS      :done, b1, 2026-08-02, 3d
    Live Sync & Math     :active, b2, after b1, 4d
\`\`\`
`
  };

  // Initialize App
  function init() {
    setupTheme(state.theme);
    setupMarked();
    setupMermaid();
    setupWebSocket();
    setupEventListeners();
    setupDiagramModalListeners();
    setupSplitResize();

    // Fetch initial active file if server is online
    fetchActiveFile();
  }

  // Configure Marked.js
  function setupMarked() {
    if (typeof marked === 'undefined') return;

    marked.setOptions({
      gfm: true,
      breaks: true,
      highlight: function (code, lang) {
        if (lang && hljs.getLanguage(lang)) {
          try {
            return hljs.highlight(code, { language: lang }).value;
          } catch (e) {}
        }
        return hljs.highlightAuto(code).value;
      }
    });

    // Custom renderer for callout alerts and mermaid blocks
    const renderer = new marked.Renderer();

    renderer.code = function (code, language) {
      if (language === 'mermaid') {
        return `<div class="mermaid-container"><div class="mermaid">${code}</div></div>`;
      }
      const validLang = language && hljs.getLanguage(language) ? language : '';
      const highlighted = validLang
        ? hljs.highlight(code, { language: validLang }).value
        : hljs.highlightAuto(code).value;
      return `<pre><code class="hljs ${validLang}">${highlighted}</code></pre>`;
    };

    marked.use({ renderer });
  }

  // Configure Mermaid.js
  function setupMermaid() {
    if (typeof mermaid === 'undefined') return;
    mermaid.initialize({
      startOnLoad: false,
      theme: state.theme === 'light' || state.theme === 'sepia' ? 'default' : 'dark',
      securityLevel: 'loose',
      fontFamily: 'Inter, sans-serif',
      gantt: {
        titleTopMargin: 25,
        barHeight: 24,
        barGap: 8,
        topPadding: 50,
        leftPadding: 130,
        gridLineStartPadding: 35,
        fontSize: 12,
        sectionFontSize: 13,
        numberSectionStyles: 4,
        axisFormat: '%Y-%m-%d',
        useWidth: 900
      }
    });
  }

  // Setup WebSocket Connection to Server
  function setupWebSocket() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${location.host}/ws`;

    try {
      state.ws = new WebSocket(wsUrl);

      state.ws.onopen = function () {
        state.wsConnected = true;
        updateConnectionUI(true, 'Live Disk Sync');
        elements.watcherState.textContent = 'Active (Connected)';
      };

      state.ws.onmessage = function (event) {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'init' || data.type === 'file-update') {
            state.filename = data.filename || state.filename;
            state.filepath = data.filepath || state.filepath;
            elements.fileNameDisplay.textContent = state.filename;
            
            // Only update editor if user isn't actively typing or if content came from disk change
            if (elements.editor.value !== data.content) {
              elements.editor.value = data.content;
              renderMarkdown(data.content);
            }
            
            updateTimestamp();
          } else if (data.type === 'save-success') {
            showToast(`Saved to ${data.filepath}`);
          }
        } catch (e) {
          console.error('Error parsing WS message:', e);
        }
      };

      state.ws.onclose = function () {
        state.wsConnected = false;
        updateConnectionUI(false, 'Disk Watch Offline');
        elements.watcherState.textContent = 'Offline (Local Only)';
        // Reconnect attempt after 3 seconds
        setTimeout(setupWebSocket, 3000);
      };

      state.ws.onerror = function () {
        state.wsConnected = false;
        updateConnectionUI(false, 'Sync Offline');
      };
    } catch (e) {
      console.warn('WebSocket server not available. Running in client mode.');
      updateConnectionUI(false, 'Client Mode');
    }
  }

  function updateConnectionUI(connected, labelText) {
    if (connected) {
      elements.liveSyncStatus.classList.remove('disconnected');
      elements.statusLabel.textContent = labelText;
    } else {
      elements.liveSyncStatus.classList.add('disconnected');
      elements.statusLabel.textContent = labelText;
    }
  }

  // Fetch initial file via REST API
  function fetchActiveFile() {
    fetch('/api/active-file')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          state.filename = data.filename;
          state.filepath = data.filepath;
          elements.fileNameDisplay.textContent = data.filename;
          elements.editor.value = data.content;
          renderMarkdown(data.content);
          updateTimestamp();
        }
      })
      .catch(() => {
        // Fallback: If no server response, load default sample
        if (!elements.editor.value.trim()) {
          elements.editor.value = SAMPLE_DOCS.default || '# Welcome to Dynamic Markdown Viewer\n\nType or paste markdown to view instant updates!';
          renderMarkdown(elements.editor.value);
        }
      });
  }

  // Main Render Function
  function renderMarkdown(rawMarkdown) {
    state.content = rawMarkdown;

    // 1. Process Math placeholders before marked parsing ($ inline $, $$ display $$)
    let processed = processMathPlaceholders(rawMarkdown);

    // 2. Parse Markdown to HTML
    let htmlOutput = typeof marked !== 'undefined' ? marked.parse(processed.text) : rawMarkdown;

    // 3. Restore Math
    htmlOutput = restoreMathPlaceholders(htmlOutput, processed.mathList);

    // 4. Sanitize HTML
    if (typeof DOMPurify !== 'undefined') {
      htmlOutput = DOMPurify.sanitize(htmlOutput, {
        ADD_TAGS: ['div', 'span', 'math', 'semantics', 'mrow', 'annotation', 'annotation-xml'],
        ADD_ATTR: ['class', 'style', 'xmlns', 'display']
      });
    }

    // 5. Update Preview DOM
    elements.previewContent.innerHTML = htmlOutput;

    // 6. Post-render features
    renderDiagrams();
    renderMathInPreview();
    buildTableOfContents();
    updateDocStats(rawMarkdown);
  }

  // Math Pre-processing & KaTeX Helpers
  function processMathPlaceholders(text) {
    const mathList = [];
    
    // Replace $$ display math $$
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (match, math) => {
      const id = `___MATH_DISPLAY_${mathList.length}___`;
      mathList.push({ id, math, display: true });
      return id;
    });

    // Replace $ inline math $
    text = text.replace(/\$([^\$\n]+?)\$/g, (match, math) => {
      const id = `___MATH_INLINE_${mathList.length}___`;
      mathList.push({ id, math, display: false });
      return id;
    });

    return { text, mathList };
  }

  function restoreMathPlaceholders(html, mathList) {
    mathList.forEach(item => {
      let katexHtml = '';
      try {
        if (typeof katex !== 'undefined') {
          katexHtml = katex.renderToString(item.math, {
            displayMode: item.display,
            throwOnError: false
          });
        } else {
          katexHtml = `<code>${item.math}</code>`;
        }
      } catch (e) {
        katexHtml = `<span class="katex-error">${item.math}</span>`;
      }
      html = html.replace(item.id, katexHtml);
    });
    return html;
  }

  function renderMathInPreview() {
    if (typeof renderMathInElement !== 'undefined') {
      try {
        renderMathInElement(elements.previewContent, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {}
    }
  }

  // Modal Zoom/Pan State
  const modalState = {
    scale: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    startX: 0,
    startY: 0
  };

  // Render Mermaid Diagrams
  function renderDiagrams() {
    if (typeof mermaid === 'undefined') return;
    const mermaidNodes = elements.previewContent.querySelectorAll('.mermaid');
    if (mermaidNodes.length === 0) return;

    mermaidNodes.forEach((node, idx) => {
      const code = node.textContent;
      const id = `mermaid-diagram-${Date.now()}-${idx}`;
      node.id = id;
      try {
        mermaid.render(id + '-svg', code).then(result => {
          node.innerHTML = result.svg;
          const container = node.closest('.mermaid-container');
          if (container && !container.querySelector('.diagram-expand-btn')) {
            const btn = document.createElement('button');
            btn.className = 'diagram-expand-btn';
            btn.innerHTML = '🔍 Fullscreen';
            btn.addEventListener('click', () => openDiagramModal(node));
            container.appendChild(btn);
          }
        }).catch(err => {
          console.warn('Mermaid rendering error:', err);
        });
      } catch (e) {}
    });
  }

  // Open Fullscreen Diagram Modal
  function openDiagramModal(mermaidNode) {
    const modal = document.getElementById('diagramModal');
    const stage = document.getElementById('diagramStage');
    if (!modal || !stage) return;

    const svgElement = mermaidNode.querySelector('svg');
    if (!svgElement) return;

    stage.innerHTML = '';
    const svgClone = svgElement.cloneNode(true);
    svgClone.removeAttribute('width');
    svgClone.removeAttribute('height');
    svgClone.style.maxWidth = 'none';
    svgClone.style.maxHeight = 'none';
    stage.appendChild(svgClone);

    modalState.scale = 1;
    modalState.panX = 0;
    modalState.panY = 0;
    updateModalTransform();

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeDiagramModal() {
    const modal = document.getElementById('diagramModal');
    if (modal) {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function updateModalTransform() {
    const stage = document.getElementById('diagramStage');
    const zoomDisplay = document.getElementById('zoomLevelDisplay');
    if (stage) {
      stage.style.transform = `translate(${modalState.panX}px, ${modalState.panY}px) scale(${modalState.scale})`;
    }
    if (zoomDisplay) {
      zoomDisplay.textContent = `${Math.round(modalState.scale * 100)}%`;
    }
  }

  function setupDiagramModalListeners() {
    const modal = document.getElementById('diagramModal');
    const backdrop = document.getElementById('diagramModalBackdrop');
    const btnClose = document.getElementById('btnCloseModal');
    const btnIn = document.getElementById('btnZoomIn');
    const btnOut = document.getElementById('btnZoomOut');
    const btnReset = document.getElementById('btnZoomReset');
    const viewport = document.getElementById('diagramViewport');

    if (!modal || !btnClose) return;

    btnClose.addEventListener('click', closeDiagramModal);
    backdrop.addEventListener('click', closeDiagramModal);

    btnIn.addEventListener('click', () => {
      modalState.scale = Math.min(modalState.scale * 1.25, 6);
      updateModalTransform();
    });

    btnOut.addEventListener('click', () => {
      modalState.scale = Math.max(modalState.scale / 1.25, 0.2);
      updateModalTransform();
    });

    btnReset.addEventListener('click', () => {
      modalState.scale = 1;
      modalState.panX = 0;
      modalState.panY = 0;
      updateModalTransform();
    });

    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.15 : 0.85;
      modalState.scale = Math.min(Math.max(modalState.scale * delta, 0.2), 6);
      updateModalTransform();
    }, { passive: false });

    viewport.addEventListener('mousedown', (e) => {
      modalState.isDragging = true;
      modalState.startX = e.clientX - modalState.panX;
      modalState.startY = e.clientY - modalState.panY;
      viewport.classList.add('dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!modalState.isDragging) return;
      modalState.panX = e.clientX - modalState.startX;
      modalState.panY = e.clientY - modalState.startY;
      updateModalTransform();
    });

    window.addEventListener('mouseup', () => {
      if (modalState.isDragging) {
        modalState.isDragging = false;
        viewport.classList.remove('dragging');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeDiagramModal();
      }
    });
  }

  // Table of Contents (Outline) Generator
  function buildTableOfContents() {
    const headings = elements.previewContent.querySelectorAll('h1, h2, h3, h4');
    elements.outlineTree.innerHTML = '';

    if (headings.length === 0) {
      elements.outlineTree.innerHTML = '<div class="outline-empty">No headings found</div>';
      return;
    }

    headings.forEach((heading, index) => {
      const text = heading.textContent;
      const level = parseInt(heading.tagName.substring(1));
      const id = heading.id || `heading-${index}`;
      heading.id = id;

      const link = document.createElement('a');
      link.className = `outline-item depth-${level}`;
      link.href = `#${id}`;
      link.textContent = text;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        heading.scrollIntoView({ behavior: 'smooth' });
      });

      elements.outlineTree.appendChild(link);
    });
  }

  // Document Statistics
  function updateDocStats(text) {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const readingTime = Math.ceil(words / 200);

    elements.statWords.textContent = `${words} words`;
    elements.statChars.textContent = `${chars} chars`;
    elements.statReading.textContent = `${readingTime} min read`;
  }

  function updateTimestamp() {
    const now = new Date();
    elements.lastUpdatedTime.textContent = now.toLocaleTimeString();
  }

  // Theme Switcher
  function setupTheme(themeName) {
    state.theme = themeName;
    document.documentElement.setAttribute('data-theme', themeName);
    localStorage.setItem('md_theme', themeName);
    elements.themeSelect.value = themeName;

    // Swap Highlight.js theme css link if available
    const hljsThemeLink = document.getElementById('hljs-theme');
    if (hljsThemeLink) {
      if (themeName === 'light' || themeName === 'sepia') {
        hljsThemeLink.href = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css';
      } else {
        hljsThemeLink.href = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark-dimmed.min.css';
      }
    }

    // Re-initialize Mermaid theme
    setupMermaid();
    if (elements.editor && elements.editor.value) {
      renderMarkdown(elements.editor.value);
    }
  }

  // Event Listeners Configuration
  function setupEventListeners() {
    // 1. Editor Typing Live Input (Debounced)
    elements.editor.addEventListener('input', () => {
      clearTimeout(state.renderDebounceTimer);
      state.renderDebounceTimer = setTimeout(() => {
        renderMarkdown(elements.editor.value);
        updateTimestamp();
      }, 120);
    });

    // 2. Synchronized Dual Scroll
    elements.editor.addEventListener('scroll', () => {
      if (state.isSyncScrolling) return;
      state.isSyncScrolling = true;
      const editor = elements.editor;
      const scrollFraction = editor.scrollTop / (editor.scrollHeight - editor.clientHeight);
      const container = elements.previewContainer;
      container.scrollTop = scrollFraction * (container.scrollHeight - container.clientHeight);
      setTimeout(() => { state.isSyncScrolling = false; }, 50);
    });

    // 3. Open Local File via File System Access API
    elements.btnOpenFile.addEventListener('click', async () => {
      if ('showOpenFilePicker' in window) {
        try {
          const [handle] = await window.showOpenFilePicker({
            types: [{ description: 'Markdown Files', accept: { 'text/markdown': ['.md', '.markdown', '.txt'] } }]
          });
          state.activeFileHandle = handle;
          const file = await handle.getFile();
          const text = await file.text();
          
          state.filename = file.name;
          elements.fileNameDisplay.textContent = file.name;
          elements.editor.value = text;
          renderMarkdown(text);
          updateTimestamp();
          showToast(`Opened local file: ${file.name}`);

          // Start background live polling for disk updates
          startLocalFileWatching(handle);
        } catch (err) {
          if (err.name !== 'AbortError') console.error(err);
        }
      } else {
        // Fallback to standard input type="file"
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.md,.markdown,.txt';
        input.onchange = async (e) => {
          const file = e.target.files[0];
          if (file) {
            const text = await file.text();
            state.filename = file.name;
            elements.fileNameDisplay.textContent = file.name;
            elements.editor.value = text;
            renderMarkdown(text);
            updateTimestamp();
          }
        };
        input.click();
      }
    });

    // 4. View Mode Segmented Controls
    elements.viewModeControl.addEventListener('click', (e) => {
      if (e.target.classList.contains('segment-btn')) {
        const mode = e.target.dataset.mode;
        state.viewMode = mode;
        
        elements.viewModeControl.querySelectorAll('.segment-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');

        elements.workspace.className = `workspace mode-${mode}`;
      }
    });

    // 5. Theme Selector
    elements.themeSelect.addEventListener('change', (e) => {
      setupTheme(e.target.value);
    });

    // 6. Preset Sample Selector
    elements.sampleSelect.addEventListener('change', (e) => {
      const val = e.target.value;
      if (SAMPLE_DOCS[val]) {
        elements.editor.value = SAMPLE_DOCS[val];
        state.filename = `${val}.md`;
        elements.fileNameDisplay.textContent = state.filename;
        renderMarkdown(SAMPLE_DOCS[val]);
        updateTimestamp();
      }
    });

    // 7. Outline Sidebar Toggle
    elements.btnToggleOutline.addEventListener('click', () => {
      elements.outlineSidebar.classList.toggle('collapsed');
    });
    elements.btnCloseOutline.addEventListener('click', () => {
      elements.outlineSidebar.classList.add('collapsed');
    });

    // 8. Save to Server Disk (Cmd+S / Ctrl+S)
    elements.btnSaveDisk.addEventListener('click', saveContentToDisk);
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        saveContentToDisk();
      }
    });

    // 9. Clear Editor
    elements.btnClearEditor.addEventListener('click', () => {
      if (confirm('Clear editor contents?')) {
        elements.editor.value = '';
        renderMarkdown('');
      }
    });

    // 10. Export Dropdown Actions
    elements.btnExport.addEventListener('click', () => {
      elements.exportMenu.classList.toggle('show');
    });
    document.addEventListener('click', (e) => {
      if (!elements.btnExport.contains(e.target) && !elements.exportMenu.contains(e.target)) {
        elements.exportMenu.classList.remove('show');
      }
    });

    elements.exportPdf.addEventListener('click', () => {
      elements.exportMenu.classList.remove('show');
      window.print();
    });

    elements.exportHtml.addEventListener('click', () => {
      elements.exportMenu.classList.remove('show');
      downloadFile(`${state.filename.replace(/\.md$/, '')}.html`, elements.previewContent.outerHTML, 'text/html');
    });

    elements.copyHtml.addEventListener('click', () => {
      elements.exportMenu.classList.remove('show');
      navigator.clipboard.writeText(elements.previewContent.innerHTML);
      showToast('HTML copied to clipboard!');
    });

    elements.exportMd.addEventListener('click', () => {
      elements.exportMenu.classList.remove('show');
      downloadFile(state.filename, elements.editor.value, 'text/markdown');
    });

    // 11. Drag and Drop Support
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', async (e) => {
      e.preventDefault();
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        if (file.name.match(/\.(md|markdown|txt)$/i)) {
          const text = await file.text();
          state.filename = file.name;
          elements.fileNameDisplay.textContent = file.name;
          elements.editor.value = text;
          renderMarkdown(text);
          showToast(`Loaded dropped file: ${file.name}`);
        }
      }
    });
  }

  // Local File System Access API Watcher
  function startLocalFileWatching(handle) {
    if (state.filePollInterval) clearInterval(state.filePollInterval);

    state.filePollInterval = setInterval(async () => {
      try {
        const file = await handle.getFile();
        if (file.lastModified > state.lastFileModified) {
          state.lastFileModified = file.lastModified;
          const text = await file.text();
          if (elements.editor.value !== text) {
            elements.editor.value = text;
            renderMarkdown(text);
            updateTimestamp();
            console.log('Local file updated dynamically from disk!');
          }
        }
      } catch (e) {
        clearInterval(state.filePollInterval);
      }
    }, 500);
  }

  // Save Content Back to Server Disk
  function saveContentToDisk() {
    if (state.ws && state.wsConnected) {
      state.ws.send(JSON.stringify({
        type: 'save-file',
        filepath: state.filepath,
        content: elements.editor.value
      }));
    } else {
      showToast('Downloaded copy (No active WS server connection)');
      downloadFile(state.filename, elements.editor.value, 'text/markdown');
    }
  }

  // Helper: File Download
  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Helper: Toast Notifications
  function showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.style.cssText = `
        position: fixed;
        bottom: 40px;
        right: 20px;
        background: var(--bg-tertiary);
        color: var(--text-primary);
        padding: 8px 16px;
        border-radius: 6px;
        border: 1px solid var(--border-color);
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        font-size: 0.825rem;
        z-index: 1000;
        transition: opacity 0.3s;
      `;
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = '1';
    setTimeout(() => { toast.style.opacity = '0'; }, 2500);
  }

  // Resizable Split Panel Handler
  function setupSplitResize() {
    let isDragging = false;

    elements.splitHandle.addEventListener('mousedown', () => {
      isDragging = true;
      elements.splitHandle.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const workspaceWidth = elements.workspace.clientWidth;
      const offsetLeft = elements.workspace.getBoundingClientRect().left;
      const mouseX = e.clientX - offsetLeft;
      
      let percentage = (mouseX / workspaceWidth) * 100;
      if (percentage < 15) percentage = 15;
      if (percentage > 85) percentage = 85;

      elements.editorPanel.style.flex = `0 0 ${percentage}%`;
      elements.previewPanel.style.flex = `0 0 ${100 - percentage}%`;
    });

    document.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        elements.splitHandle.classList.remove('dragging');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    });
  }

  // Launch app when DOM is ready
  document.addEventListener('DOMContentLoaded', init);
})();
