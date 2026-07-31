const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: '/ws' });

// Parse command line arguments
// Usage: node server.js [file-or-dir-path] [port]
const args = process.argv.slice(2);
let targetPath = args.find(a => !a.startsWith('--') && isNaN(a)) || 'sample.md';
let requestedPort = parseInt(args.find(a => !isNaN(a))) || 3000;

// Resolve target path
let absoluteTargetPath = path.resolve(process.cwd(), targetPath);

// Fallback to sample.md if requested file doesn't exist
if (!fs.existsSync(absoluteTargetPath)) {
  const fallback = path.resolve(__dirname, 'sample.md');
  if (fs.existsSync(fallback)) {
    console.log(`\x1b[33m[Notice]\x1b[0m File "${targetPath}" not found. Falling back to "${fallback}".`);
    absoluteTargetPath = fallback;
  } else {
    // Create default sample file
    fs.writeFileSync(absoluteTargetPath, '# Welcome to Dynamic Markdown Viewer\n\nEdit this file to see instant updates!', 'utf8');
  }
}

let activeFile = absoluteTargetPath;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API: Get initial active file info & content
app.get('/api/active-file', (req, res) => {
  try {
    const content = fs.readFileSync(activeFile, 'utf8');
    res.json({
      success: true,
      filename: path.basename(activeFile),
      filepath: activeFile,
      content: content
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// API: List markdown files in target directory
app.get('/api/files', (req, res) => {
  try {
    const dir = fs.statSync(activeFile).isDirectory() ? activeFile : path.dirname(activeFile);
    const files = fs.readdirSync(dir)
      .filter(f => f.endsWith('.md') || f.endsWith('.markdown'))
      .map(f => ({
        name: f,
        path: path.join(dir, f),
        active: path.join(dir, f) === activeFile
      }));
    res.json({ success: true, directory: dir, files });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Setup File System Watcher
let watcher = null;

function setupWatcher(filePath) {
  if (watcher) {
    watcher.close();
  }

  activeFile = filePath;
  console.log(`\x1b[36m[Watcher]\x1b[0m Watching for live updates on: \x1b[32m${activeFile}\x1b[0m`);

  watcher = chokidar.watch(activeFile, {
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: 100,
      pollInterval: 50
    }
  });

  watcher.on('change', (changedPath) => {
    console.log(`\x1b[33m[File Changed]\x1b[0m ${changedPath} at ${new Date().toLocaleTimeString()}`);
    broadcastFileUpdate(changedPath);
  });
}

function broadcastFileUpdate(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const payload = JSON.stringify({
      type: 'file-update',
      filename: path.basename(filePath),
      filepath: filePath,
      content: content,
      timestamp: Date.now()
    });

    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  } catch (err) {
    console.error(`\x1b[31m[Error Reading File]\x1b[0m`, err);
  }
}

// WebSocket Connection handling
wss.on('connection', (ws) => {
  console.log('\x1b[34m[Client Connected]\x1b[0m Browser viewer connected to WebSocket live sync.');

  // Send initial content immediately
  try {
    const content = fs.readFileSync(activeFile, 'utf8');
    ws.send(JSON.stringify({
      type: 'init',
      filename: path.basename(activeFile),
      filepath: activeFile,
      content: content,
      timestamp: Date.now()
    }));
  } catch (err) {
    console.error('Error sending initial content to client:', err);
  }

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      if (data.type === 'save-file') {
        const target = data.filepath || activeFile;
        fs.writeFileSync(target, data.content, 'utf8');
        console.log(`\x1b[32m[Saved to Disk]\x1b[0m ${target}`);
        // Broadcast confirmation
        ws.send(JSON.stringify({ type: 'save-success', filepath: target }));
      } else if (data.type === 'switch-file') {
        if (fs.existsSync(data.filepath)) {
          setupWatcher(data.filepath);
          broadcastFileUpdate(data.filepath);
        }
      }
    } catch (err) {
      console.error('Error handling WebSocket message:', err);
    }
  });

  ws.on('close', () => {
    console.log('\x1b[90m[Client Disconnected]\x1b[0m');
  });
});

// Start initial watcher
setupWatcher(activeFile);

// Start server with fallback ports if port is in use
function startServer(port) {
  server.listen(port, () => {
    console.log('\n======================================================');
    console.log(`🚀 \x1b[1m\x1b[32mDynamic Markdown Viewer Running!\x1b[0m`);
    console.log(`🌐 Open in browser: \x1b[36mhttp://localhost:${port}\x1b[0m`);
    console.log(`📄 Watching File:   \x1b[33m${activeFile}\x1b[0m`);
    console.log('======================================================\n');
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${port} in use, trying ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer(requestedPort);
