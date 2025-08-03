import { BrowserWindow, ipcMain, IpcMainInvokeEvent, dialog, app } from "electron";
import log from "electron-log";
import * as fs from "fs";
import * as path from "path";
import { IpcChannel } from "../../types/ipc";
import { Settings, SoundType } from "../../types/settings";
import { getAllowPostpone, getBreakLength, postponeBreak } from "./breaks";
import { getSettings, setSettings } from "./store";
import { getWindows } from "./windows";

export function sendIpc(channel: IpcChannel, ...args: unknown[]): void {
  const windows: BrowserWindow[] = getWindows();

  log.info(`Send event ${channel}`, args);

  for (const window of windows) {
    if (!window) {
      continue;
    }

    window.webContents.send(channel, ...args);
  }
}

ipcMain.handle(IpcChannel.AllowPostponeGet, (): boolean => {
  log.info(IpcChannel.AllowPostponeGet);
  return getAllowPostpone();
});

ipcMain.handle(IpcChannel.BreakPostpone, (): void => {
  log.info(IpcChannel.BreakPostpone);
  postponeBreak();
});

ipcMain.handle(
  IpcChannel.SoundStartPlay,
  (_event: IpcMainInvokeEvent, type: SoundType): void => {
    log.info(IpcChannel.SoundStartPlay);
    sendIpc(IpcChannel.SoundStartPlay, type);
  }
);

ipcMain.handle(
  IpcChannel.SoundEndPlay,
  (_event: IpcMainInvokeEvent, type: SoundType): void => {
    log.info(IpcChannel.SoundEndPlay);
    sendIpc(IpcChannel.SoundEndPlay, type);
  }
);

ipcMain.handle(IpcChannel.SettingsGet, (): Settings => {
  log.info(IpcChannel.SettingsGet);
  return getSettings();
});

ipcMain.handle(
  IpcChannel.SettingsSet,
  (_event: IpcMainInvokeEvent, settings: Settings): void => {
    log.info(IpcChannel.SettingsSet);
    setSettings(settings);
  }
);

ipcMain.handle(IpcChannel.BreakLengthGet, (): Date => {
  log.info(IpcChannel.BreakLengthGet);
  return getBreakLength();
});

ipcMain.handle(IpcChannel.FileUploadOpen, async (): Promise<string | null> => {
  log.info(IpcChannel.FileUploadOpen);
  
  const result = await dialog.showOpenDialog({
    title: "Select Custom Sound File",
    filters: [
      { name: "Audio Files", extensions: ["wav", "mp3", "ogg", "m4a", "aac"] },
      { name: "All Files", extensions: ["*"] }
    ],
    properties: ["openFile"]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  return result.filePaths[0];
});

ipcMain.handle(
  IpcChannel.CustomSoundAdd,
  async (_event: IpcMainInvokeEvent, filePath: string): Promise<string | null> => {
    log.info(IpcChannel.CustomSoundAdd, filePath);
    
    try {
      // Create a custom sounds directory in the app data
      const userDataPath = app.getPath("userData");
      const customSoundsDir = path.join(userDataPath, "custom-sounds");
      
      // Ensure the directory exists
      if (!fs.existsSync(customSoundsDir)) {
        fs.mkdirSync(customSoundsDir, { recursive: true });
      }
      
      // Copy the file to our custom sounds directory
      const fileName = path.basename(filePath);
      const destPath = path.join(customSoundsDir, fileName);
      
      fs.copyFileSync(filePath, destPath);
      log.info("Custom sound file copied to:", destPath);
      
      return destPath;
    } catch (error) {
      log.error("Error copying custom sound file:", error);
      return null;
    }
  }
);

ipcMain.handle(IpcChannel.CustomSoundGet, async (): Promise<string[]> => {
  log.info(IpcChannel.CustomSoundGet);
  
  try {
    const userDataPath = app.getPath("userData");
    const customSoundsDir = path.join(userDataPath, "custom-sounds");
    
    if (!fs.existsSync(customSoundsDir)) {
      return [];
    }
    
    const files = fs.readdirSync(customSoundsDir);
    const audioFiles = files
      .filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.wav', '.mp3', '.ogg', '.m4a', '.aac'].includes(ext);
      })
      .map(file => path.join(customSoundsDir, file));
    
    return audioFiles;
  } catch (error) {
    log.error("Error getting custom sound files:", error);
    return [];
  }
});

ipcMain.handle(
  IpcChannel.CustomSoundPlay,
  (_event: IpcMainInvokeEvent, filePath: string): void => {
    log.info(IpcChannel.CustomSoundPlay, filePath);
    sendIpc(IpcChannel.CustomSoundPlay, filePath);
  }
);