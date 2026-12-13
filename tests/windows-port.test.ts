import { expect, it } from "vitest";
import { planPaths } from "../src/ingest/fromDataTransfer";
import { safeBoardName } from "../src/store/boards";
import { shellQuote } from "../src/board/mcpInfo";

it("imports Windows drive and UNC file names without including their folders", () => {
  expect(planPaths(["C:\\Users\\A B\\클립.mp4", "\\\\server\\share\\ref.psd", "C:\\a\\skip.exe"]))
    .toEqual({ accept: [
      { path: "C:\\Users\\A B\\클립.mp4", name: "클립.mp4", kind: "Video" },
      { path: "\\\\server\\share\\ref.psd", name: "ref.psd", kind: "PSD" },
    ], skipped: ["skip.exe"] });
});
it("creates usable Windows board names", () => {
  expect(safeBoardName('bad\\name<>"|?*')).toBe("bad-name------");
  expect(safeBoardName("Moodboard. ")).toBe("Moodboard");
  expect(safeBoardName("CON.txt")).toBe("_CON.txt");
  expect(safeBoardName("LPT1")).toBe("_LPT1");
});
it("quotes PowerShell paths without expanding dollar signs or breaking apostrophes", () => {
  expect(shellQuote("C:\\Users\\O'Brien $test\\mcp.js", true)).toBe("'C:\\Users\\O''Brien $test\\mcp.js'");
});
