# Repeat last commands

Quickly repeat recent Obsidian commands and manage your Command Palette (aliases, pins, hidden commands, hotkeys) and Quick Switcher previews straight from the keyboard.

## Contents

- [Commands](#commands)
- [Command Palette](#command-palette)
- [Quick Switcher](#quick-switcher)
- [Settings & Bulk Management](#settings--bulk-management)
- [Installation](#installation)
- [Development](#development)

---

## Commands

- **`Repeat last commands: Last command`** — re-runs your most recent command immediately.
- **`Repeat last commands: Last commands`** — opens your recent commands list (`Alt+I` excludes the selected entry from future history).

---

## Command Palette

![Command Palette shortcuts bar and excluded-from-history icon](img/command_palette.png)

| Shortcut | Action |
| --- | --- |
| `Alt+A` | Create, edit, or delete an alias for the selected command |
| `Alt+P` | Pin or unpin the selected command |
| `Alt+-` / `Alt++` | Hide the selected command / open the hidden commands list |
| `Alt+I` | Toggle whether the command is tracked in `Last command(s)` |
| `Alt+H` | Edit hotkey in Settings (reopens the Command Palette on close) |

---

## Quick Switcher

![Quick Switcher external files highlight and Alt+S preview shortcut](img/quick_switcher.png)

---

## Settings & Bulk Management

The palette shortcuts act on one command at a time. Open **Settings → Repeat last commands** for bulk operations and advanced management through the three highlighted modals:

![Settings page highlighting the three bulk management modal buttons](img/settings_modals.png)

- **Manage excluded** — add commands by name via a searchable picker, remove individually, or `Remove all`.
- **Manage aliases** — search, edit aliases inline (`Enter` to save, `Esc` to cancel), or `Delete all`.
- **Manage hidden** — search and restore hidden commands individually or `Restore all`.

---

## Installation

1. **Community Plugins**: **Settings → Community plugins → Browse**, search **Repeat last commands**, install, and enable.
2. **Manual**: download `main.js`, `manifest.json`, and `styles.css` from [Releases](https://github.com/3C0D/obsidian-repeat-last-commands/releases) into `<vault>/.obsidian/plugins/repeat-last-commands/`.

## Development

- `yarn dev` — watch & build into `TestVault` (`.env`)
- `yarn build` — type-check (`tsc`) & production build
- `yarn real` — build & copy into `RealVault` (`.env`)
- `yarn lint` — run ESLint
- `yarn test` — run unit tests (`node --test`)

MIT License · [Issues](https://github.com/3C0D/obsidian-repeat-last-commands/issues)
