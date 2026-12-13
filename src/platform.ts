export const isWindows = typeof navigator !== "undefined" && /Win/i.test(navigator.platform);

/** Keep macOS symbols on Mac and use the Windows key names in the same controls. */
export function shortcut(keys: string, windows = isWindows): string {
  return windows ? keys.replace(/⌥/g, "Alt+").replace(/⇧/g, "Shift+").replace(/⌘/g, "Ctrl+").replace(/⌫/g, "Delete") : keys;
}
