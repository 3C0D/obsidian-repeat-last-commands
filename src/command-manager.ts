import { Notice } from 'obsidian';
import type RepeatLastCommands from './main.ts';
import { getCommandName, getModalCmdVars } from './cmd-utils.ts';
import { LastCommandsModal } from './modals.ts';
import { shouldExcludeCommand } from './palette.ts';
import type { CommandPalettePluginInstance } from 'obsidian-typings';

export class CommandManager {
	private instance: CommandPalettePluginInstance;
	private isExecuting = false;

	constructor(private plugin: RepeatLastCommands) {
		const { instance } = getModalCmdVars(this.plugin);
		this.instance = instance;
	}

	private sanitizeRecentCommands(): string[] {
		if (!Array.isArray(this.instance.recentCommands)) {
			this.instance.recentCommands = [];
		} else {
			this.instance.recentCommands = this.instance.recentCommands.filter(
				(id: string) => !shouldExcludeCommand(this.plugin.settings, id)
			);
		}
		return this.instance.recentCommands;
	}

	public async executeLastCommand(): Promise<void> {
		if (this.isExecuting) {
			return;
		}

		const lastCommands = this.sanitizeRecentCommands();
		const lastCommand = lastCommands[0];

		if (!lastCommand) {
			this.handleNoCommand();
			return;
		}

		this.isExecuting = true;
		try {
			if (this.plugin.settings.notify) {
				new Notice(getCommandName(this.plugin.app, lastCommand));
			}
			this.plugin.app.commands.executeCommandById(lastCommand);
		} finally {
			this.isExecuting = false;
		}
	}

	public async showCommandsList(): Promise<void> {
		const lastCommands = this.sanitizeRecentCommands();

		if (lastCommands.length) {
			new LastCommandsModal(this.plugin).open();
		} else {
			this.handleNoCommand();
		}
	}

	// Opens command palette by default when no command is found
	private handleNoCommand(): void {
		if (this.plugin.settings.ifNoCmdOpenPalette) {
			new Notice('No last command.\nOpening command palette...');
			setTimeout(() => {
				this.plugin.app.commands.executeCommandById('command-palette:open');
			}, 400);
		} else {
			new Notice('No last command.');
		}
	}
}
