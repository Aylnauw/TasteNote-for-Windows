import { expect, it } from "vitest";
import { shortcut } from "./platform";
it("uses readable Windows modifier names", () => {
  expect(shortcut("⌥⌘G", true)).toBe("Alt+Ctrl+G");
  expect(shortcut("⇧⌘Z", true)).toBe("Shift+Ctrl+Z");
  expect(shortcut("⌘K", false)).toBe("⌘K");
});
