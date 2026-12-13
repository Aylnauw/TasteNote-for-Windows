# TasteNote for Windows

Windows port of [Aylnauw/Tastenote](https://github.com/Aylnauw/Tastenote), preserving the original MIT license and Git history.

A macOS and Windows app for collecting motion-design references on an infinite canvas. You mark each reference with a like or a dislike and a one-line reason. Claude can then read the boards through a local MCP server.

- **Cards:** videos (with frame scrubbing), images, PSD and AI files (previewed through Quick Look on macOS or Explorer thumbnail providers on Windows), links, sticky notes, text, shapes, pen strokes, emoji and comments, joined with arrows and grouped in frames.
- **Likes, dislikes and reasons:** each card has a like, a dislike and a reason. A "Without a reason" queue walks you through the cards that still lack one.
- **Inbox:** files dropped into the iCloud Drive folder `Tastenote Inbox` show up on the canvas, ready to place. [docs/ios-shortcut.md](docs/ios-shortcut.md) builds an iPhone share-sheet shortcut that sends there.
- **Plain files:** everything is saved under `~/Assets/References/<board>/`. The original files stay as they are. Each one gets a `.md` beside it with the verdict, reason and source, and the board layout goes in `board.json`.
- **MCP:** a read-only stdio server with the tools `list_boards`, `get_board`, `get_reference`, `search_references` and `get_taste`. The app's MCP button gives you the line to paste into Claude Code or Claude Desktop.

## Install

macOS: see the [upstream project](https://github.com/Aylnauw/Tastenote) for Apple silicon `.dmg` releases.

Windows: download the x64 NSIS `.exe` installer from [Releases](https://github.com/Aylnauw/TasteNote-for-Windows/releases/latest), or build it using the commands below. The installer installs for the current user. Windows builds are unsigned.

The app is not signed with an Apple Developer ID. On first launch, macOS blocks it. To open it:

- Control-click the app and choose Open, or
- allow it in System Settings → Privacy & Security.

The MCP server runs on Node.js, which must be installed separately.

## Build from source

Requirements: macOS or Windows 10/11 x64, Node.js 24, Rust (stable) and the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/). Windows requires the Microsoft C++ Build Tools with Desktop development with C++, plus WebView2.

```bash
npm ci
npm run build:mcp
npm run tauri dev      # run
npm run tauri build    # .dmg (macOS) or nsis/*.exe (Windows) under src-tauri/target/release/bundle/
npm test               # unit tests
```

## Windows notes

- References are saved to `%USERPROFILE%\Assets\References\<board>\`. The Markdown and board.json formats are shared with macOS.
- File, image and text paste use Ctrl+V. File and link drops use WebView2 drag data. Boards move to the Recycle Bin when deleted.
- Video/PSD/AI thumbnails use installed Explorer thumbnail handlers. Without a handler the original is still imported, but its thumbnail may be unavailable. Video playback depends on WebView2's supported codecs.
- iCloud Inbox defaults to `%USERPROFILE%\iCloudDrive\Tastenote Inbox` when iCloud Drive exists. Set `TASTENOTE_INBOX` to an existing folder for another location or a non-iCloud workflow.
- Set `TASTENOTE_REFS_DIR` for a custom References root in both the app and MCP environment. The MCP server also accepts its legacy `TASTENOTE_ROOT` override.
- Install Node.js separately for MCP, restart the app, and copy its MCP settings. The Windows Claude Code snippet is intended for PowerShell.
- Optional demo images are not included in this repository; source builds open an empty board when those assets are unavailable.

The workflow definition in `ci/desktop.yml` tests and builds Windows and macOS, and uploads installer artifacts. To enable GitHub Actions, move it to `.github/workflows/desktop.yml` using an account/token with the `workflow` scope. The publishing credential used for this initial release did not include that scope. The workflow does not publish releases.

## Keys on the board

| Action | Keys (macOS) |
| --- | --- |
| Move the board | two-finger scroll, Space+drag, or the Hand tool (H) |
| Zoom | pinch, or ⌘+scroll |
| Select with a box | drag on empty canvas (three-finger drag on a trackpad) |
| Undo, redo | ⌘Z, ⇧⌘Z |
| Duplicate | ⌘D |
| Search | ⌘K |
| Frame the selection | ⌥⌘G |

On Windows, use Ctrl in place of ⌘, Alt in place of ⌥, and Ctrl+Y or Ctrl+Shift+Z for redo.

## Licence

[MIT](LICENSE)
