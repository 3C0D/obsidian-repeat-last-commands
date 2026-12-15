# Repeat last commands

Quickly repeat recent Obsidian commands and manage your Command Palette (aliases, pins, hidden commands, hotkeys) and Quick Switcher previews straight from the keyboard.

## Contents

- [Commands](#commands)
- [Command Palette Shortcuts](#command-palette-shortcuts)
- [Quick Switcher Preview](#quick-switcher-preview)
- [Settings & Bulk Management](#settings--bulk-management)
- [Installation](#installation)
- [Development](#development)

---

## Commands

- **`Repeat last commands: Last command`** — immediately re-runs your most recent command (optional notice shows the command name).
- **`Repeat last commands: Last commands`** — opens a list of your recent commands to pick from. Press **`Alt+I`** on any entry to exclude it from recent history.

---

## Command Palette Shortcuts

All shortcuts are shown directly in the Command Palette footer bar:

| Shortcut | Action |
| --- | --- |
| `Alt+A` | Create, edit, or delete an alias for the selected command |
| `Alt+P` | Pin or unpin the selected command |
| `Alt+-` / `Alt++` | Hide the selected command / open the hidden commands list |
| `Alt+I` | Toggle whether the selected command is tracked in `Last command(s)` (marked with a slashed history icon) |
| `Alt+H` | Open Obsidian Hotkeys filtered to the selected command |

Items marked with `*` in the footer bar have additional management tools in **Settings**.

---

## Quick Switcher Preview

- Press **`Alt+S`** to preview the selected vault file.
- Press **`Escape`** once to close the preview, and a second time to close the Quick Switcher.
- Files opened from outside the vault (`file:...`) are highlighted in warning color; pressing `Alt+S` on them shows a notice since Obsidian previews only work for vault files.

---

## Settings & Bulk Management

Open **Settings → Repeat last commands** for options organized into:

- **Repeat last command(s)** — open palette when history is empty, track shortcut-triggered commands, keep history across restarts, and manage tracking exclusions.
- **Last command** — toggle execution notice.
- **Last commands (modal)** — maximum number of recent commands to display.
- **Command palette management** — bulk management modals for aliases and hidden commands.

### Why use the Settings modals?

The palette shortcuts handle one command at a time; the three Settings modals (**Manage excluded**, **Manage aliases**, **Manage hidden**) add:

- **Search** across all your excluded commands, aliases, or hidden commands.
- **Inline alias editing** without reopening the Command Palette.
- **Command picker** to exclude any command from tracking by name (no command IDs needed).
- **Bulk actions** (`Delete all` / `Restore all` / `Remove all`, with confirmation) to clean up multiple items at once.

---

## Installation

### Community Plugins

1. Open **Settings → Community plugins** and turn off Restricted Mode.
2. Click **Browse**, search for **Repeat last commands**, install, and enable.

### Manual

1. Download the latest release from [GitHub Releases](https://github.com/3C0D/obsidian-repeat-last-commands/releases).
2. Extract `main.js`, `manifest.json`, and `styles.css` into `<vault>/.obsidian/plugins/repeat-last-commands/`.
3. Enable the plugin in Obsidian Settings.

---

## Development

- **`yarn install`** — install dependencies.
- **`yarn dev`** — watch and rebuild into the `TestVault` configured in `.env`.
- **`yarn build`** — type-check (`tsc`) and build for production.
- **`yarn real`** — build and copy into the `RealVault` configured in `.env`.
- **`yarn lint`** / **`yarn lint:fix`** — run ESLint.

## License

MIT — issues and suggestions welcome on [GitHub Issues](https://github.com/3C0D/obsidian-repeat-last-commands/issues).
