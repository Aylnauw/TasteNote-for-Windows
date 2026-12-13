import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const MAX_BYTES = 300 * 1024;
const QUALITIES = [70, 55, 40, 28, 18, 10];

// Paths travel through the environment, never through executable PowerShell text.
// System.Drawing ships with Windows PowerShell, so the standalone MCP bundle needs no native npm modules.
const WINDOWS_PREVIEW = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile($env:TASTENOTE_IMAGE_INPUT)
try {
  $ratio = [Math]::Min(1, 768 / [double][Math]::Max($src.Width, $src.Height))
  $bmp = New-Object System.Drawing.Bitmap ([int][Math]::Max(1, [Math]::Round($src.Width * $ratio))), ([int][Math]::Max(1, [Math]::Round($src.Height * $ratio)))
  try {
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try {
      $g.Clear([System.Drawing.Color]::White)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($src, 0, 0, $bmp.Width, $bmp.Height)
    } finally { $g.Dispose() }
    $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
    foreach ($q in 70,55,40,28,18,10) {
      $params = New-Object System.Drawing.Imaging.EncoderParameters 1
      try {
        $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$q)
        $bmp.Save($env:TASTENOTE_IMAGE_OUTPUT, $codec, $params)
      } finally { $params.Dispose() }
      if ((Get-Item -LiteralPath $env:TASTENOTE_IMAGE_OUTPUT).Length -le 307200) { exit 0 }
    }
    exit 1
  } finally { $bmp.Dispose() }
} finally { $src.Dispose() }
`;

/**
 * Downscale an image to a JPEG with a long side of at most 768px and at most 300KB (macOS `sips`).
 * Returns null when sips cannot read the file or no quality fits. `absPath` must already be validated.
 * Temp files live in a private os.tmpdir() folder that is always removed.
 */
export async function previewJpeg(absPath: string): Promise<Buffer | null> {
  const dir = await fs.mkdtemp(join(tmpdir(), "tastenote-mcp-img-"));
  try {
    const out = join(dir, "out.jpg");
    if (process.platform === "win32") {
      try {
        await run(join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe"),
          ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(WINDOWS_PREVIEW, "utf16le").toString("base64")],
          { timeout: 20_000, windowsHide: true, env: { ...process.env, TASTENOTE_IMAGE_INPUT: absPath, TASTENOTE_IMAGE_OUTPUT: out } });
        const data = await fs.readFile(out);
        return data.length > 0 && data.length <= MAX_BYTES ? data : null;
      } catch { return null; }
    }
    let last: Buffer | null = null;
    for (const q of QUALITIES) {
      try {
        await run("sips", ["-Z", "768", "-s", "format", "jpeg", "-s", "formatOptions", String(q), absPath, "--out", out], { timeout: 20_000 });
      } catch {
        return null;
      }
      try {
        last = await fs.readFile(out); // sips can exit 0 without writing (empty or malformed input)
      } catch {
        return null;
      }
      if (last.length <= MAX_BYTES) return last;
    }
    return null;
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}
