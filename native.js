// Android shell. Only the "app" build mode loads this module.
import { registerPlugin, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { KeepAwake } from "@capacitor-community/keep-awake";

const Shell = registerPlugin("Shell");
export const onBack = (handled) =>
  App.addListener("backButton", () => {
    if (!handled()) App.minimizeApp();
  });
// WebView keeps reporting "visible" after the app leaves the screen.
export const onLeave = (stop) =>
  App.addListener("appStateChange", ({ isActive }) => isActive || stop());
export const keepAwake = (on) =>
  on ? KeepAwake.keepAwake() : KeepAwake.allowSleep();
export function bars(dark) {
  const [r, g, b] = getComputedStyle(document.body)
    .backgroundColor.match(/\d+/g)
    .map(Number);
  return Promise.all([
    SystemBars.setStyle({
      style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
    }),
    Shell.setBackground({ r, g, b }),
  ]);
}
// WebView cannot download blobs. Hand the file to the system share sheet.
export async function saveFile(name, data) {
  const { uri } = await Filesystem.writeFile({
    path: name,
    data,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  await Share.share({ files: [uri] }).catch((e) => {
    if (!/cancel/i.test(e.message)) throw e;
  });
}
