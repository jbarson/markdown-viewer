#!/usr/bin/env python3
"""
Lightweight Desktop App Launcher for Dynamic Markdown Viewer
Uses macOS native WKWebView via pywebview / webview
"""
import sys
import subprocess
import time
import urllib.request

def ensure_server():
    """Ensure the local Node.js WebSocket/Express server is running."""
    try:
        urllib.request.urlopen("http://localhost:3000/api/active-file", timeout=1)
        print("[Launcher] Server already running at http://localhost:3000")
        return None
    except Exception:
        print("[Launcher] Starting background Node.js server...")
        proc = subprocess.Popen(["node", "server.js"], cwd=sys.path[0])
        time.sleep(1.5)
        return proc

def main():
    server_proc = ensure_server()
    
    try:
        import webview
    except ImportError:
        print("\x1b[33m[Notice]\x1b[0m Installing pywebview for lightweight macOS desktop window...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "pywebview"])
        import webview

    window = webview.create_window(
        title="Dynamic Markdown Viewer",
        url="http://localhost:3000",
        width=1280,
        height=800,
        min_size=(800, 600),
        resizable=True
    )
    
    print("🚀 Launching Desktop App Window...")
    webview.start()

    if server_proc:
        server_proc.terminate()

if __name__ == "__main__":
    main()
