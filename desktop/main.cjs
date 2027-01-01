const { app, BrowserWindow, shell, dialog } = require("electron");

const APP_URL = "https://gsplareference.com";
const TRUSTED_HOSTS = new Set(["gsplareference.com", "www.gsplareference.com"]);

function isTrustedUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === "https:" && TRUSTED_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    title: "AG.LA RÉFÉRENCE — Gestion scolaire",
    backgroundColor: "#ffffff",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  win.once("ready-to-show", () => win.show());

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("mailto:") || url.startsWith("tel:")) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (!isTrustedUrl(url)) {
      event.preventDefault();
      if (url.startsWith("https://")) shell.openExternal(url).catch(() => {});
    }
  });

  win.webContents.on("render-process-gone", () => {
    dialog.showMessageBox(win, {
      type: "warning",
      title: "AG.LA RÉFÉRENCE",
      message: "La fenêtre du logiciel a rencontré un problème.",
      detail: "Fermez puis relancez le logiciel. Vos données enregistrées en ligne ne sont pas supprimées."
    }).catch(() => {});
  });

  win.loadURL(APP_URL).catch(() => {
    dialog.showMessageBox(win, {
      type: "error",
      title: "Connexion Internet nécessaire",
      message: "Impossible de joindre AG.LA RÉFÉRENCE.",
      detail: "Vérifiez la connexion Internet puis relancez le logiciel."
    }).catch(() => {});
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
