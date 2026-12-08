/**
 * Xyron Sinhala Keyboard – Windows desktop shell (Electron).
 * Serves the bundled static app from a tiny local server (127.0.0.1) so that
 * absolute asset paths and the service worker behave exactly like on the web.
 */
const { app, BrowserWindow, Menu, shell } = require("electron");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "app");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json",
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        let pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
        if (pathname.endsWith("/")) pathname += "index.html";
        let file = path.normalize(path.join(ROOT, pathname));
        if (!file.startsWith(ROOT)) {
          res.writeHead(403).end("Forbidden");
          return;
        }
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
          const withHtml = file + ".html";
          file = fs.existsSync(withHtml) ? withHtml : path.join(ROOT, "index.html");
        }
        const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
        fs.createReadStream(file).pipe(res);
      } catch (e) {
        res.writeHead(500).end("Server error");
      }
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

let win;

async function createWindow() {
  const port = await startServer();
  win = new BrowserWindow({
    width: 1180,
    height: 800,
    minWidth: 420,
    minHeight: 560,
    backgroundColor: "#0b0b0f",
    title: "Xyron Sinhala Keyboard",
    icon: path.join(__dirname, "build", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  Menu.setApplicationMenu(null);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith(`http://127.0.0.1:${port}`)) {
      e.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });

  await win.loadURL(`http://127.0.0.1:${port}/`);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(createWindow);
  app.on("window-all-closed", () => app.quit());
}
