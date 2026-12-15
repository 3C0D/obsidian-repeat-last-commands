import { Plugin } from 'obsidian';
import type { RLCSettings } from './global.d.ts';
import { DEFAULT_SETTINGS } from './constants.ts';
import { onCommandTrigger } from './palette.ts';

import { CommandManager } from './command-manager.ts';
import { KeyboardManager } from './keyboard-manager.ts';
import { registerCommandFilter } from './command-filter.ts';
import { UIManager } from './ui-manager.ts';
import { RLCSettingTab } from './settings.ts';
import { cleanupHoverPreview } from './switcher.ts';
import { getModalCmdVars } from './cmd-utils.ts';
import { stripAliasPrefix } from './logic.ts';

export default class RepeatLastCommands extends Plugin {
	settings!: RLCSettings;
	commandManager!: CommandManager;
	keyboardManager!: KeyboardManager;
	uiManager!: UIManager;

	async onload(): Promise<void> {
		// Load user settings from storage
		await this.loadSettings();
		this.addSettingTab(new RLCSettingTab(this));

		// Initialize the command manager that centralizes recent commands execution logic
		this.commandManager = new CommandManager(this);

		// Initialize the keyboard manager for command palette shortcuts
		this.keyboardManager = new KeyboardManager(this);

		// Initialize the UI manager for interface elements
		this.uiManager = new UIManager(this);

		// Register filter that modifies command display (aliases, exclusions)
		this.register(registerCommandFilter(this));

		// Monitor command palette opening to add additional information
		this.register(onCommandTrigger(this));

		// Register hover link source for quick switcher preview
		this.registerHoverLinkSource('switcher', {
			display: 'Quick Switcher',
			defaultMod: false
		});

		// Configure specific keyboard shortcuts in the command palette (Alt+A, Alt+P, etc.)
		this.keyboardManager.registerKeyBindings();
		this.register(() => this.keyboardManager.unregisterKeyBindings());

		// Clear persisted recent commands on startup when the user prefers a fresh history
		if (!this.settings.keepRecentCommands) {
			this.app.workspace.onLayoutReady(() => {
				try {
					const { instance } = getModalCmdVars(this);
					instance.recentCommands = [];
				} catch {
					// Ignore if command palette is not available
				}
			});
		}

		// Define command to repeat the last executed command
		this.addCommand({
			id: 'repeat-last-command',
			name: 'Last command',
			callback: async () => {
				await this.commandManager.executeLastCommand();
			}
		});

		// Define command to display and choose from recent commands
		this.addCommand({
			id: 'repeat-commands',
			name: 'Last commands',
			callback: async () => {
				await this.commandManager.showCommandsList();
			}
		});
	}

	async loadSettings(): Promise<void> {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	onunload(): void {
		// Clean up any active quick switcher preview scope and injected UI elements
		cleanupHoverPreview();
		this.uiManager?.cleanup();
		// Remove all aliases when plugin is disabled
		this.removeAllAliases();
	}

	removeAllAliases(): void {
		// Get all commands
		const commands = this.app.commands.commands;

		// For each command that has an alias in our settings
		Object.keys(this.settings.aliases).forEach((commandId) => {
			const command = commands[commandId];
			if (command) {
				// Reset to original name (without our alias prefix)
				command.name = stripAliasPrefix(command.name);
			}
		});
	}
}
