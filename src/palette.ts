import type { Command } from 'obsidian';
import type RepeatLastCommands from './main.ts';
import { around } from 'monkey-around';
import { getModalCmdVars } from './cmd-utils.ts';
import { recordRecentCommand, shouldExcludeCommand } from './logic.ts';

export { shouldExcludeCommand };

export function onCommandTrigger(plugin: RepeatLastCommands): any {
	return around(plugin.app.commands, {
		executeCommand(originalMethod) {
			return function (this: any, command: Command, event?: Event) {
				const commandId = command.id;

				if (commandId === 'command-palette:open') {
					plugin.uiManager.addInfoToPalette();
				}

				if (commandId === 'switcher:open') {
					const observer = new MutationObserver((_, obs) => {
						const modalEl = document.querySelector(
							'.modal-container .prompt'
						) as HTMLElement;
						if (modalEl) {
							obs.disconnect();
							const switcher =
								plugin.app.internalPlugins.getPluginById('switcher');
							const activeModal = (switcher as any)?.instance?.activeModal;
							plugin.uiManager.addInfoToSwitcher(modalEl, activeModal);
						}
					});
					observer.observe(document.body, {
						childList: true,
						subtree: true
					});
				}

				const result =
					originalMethod && originalMethod.call(this, command, event);

				// Strip excluded commands if Obsidian's Command Palette pushed them, or track shortcut commands
				if (shouldExcludeCommand(plugin.settings, commandId)) {
					try {
						const { instance } = getModalCmdVars(plugin);
						const index = instance.recentCommands?.indexOf(commandId) ?? -1;
						if (index > -1) {
							instance.recentCommands.splice(index, 1);
						}
					} catch {
						// Ignore errors if command palette is not available
					}
				} else if (plugin.settings.includeShortcuts) {
					try {
						const { instance } = getModalCmdVars(plugin);
						instance.recentCommands = recordRecentCommand(
							instance.recentCommands ?? [],
							commandId
						);
					} catch {
						// Ignore errors if command palette is not available
					}
				}

				return result;
			};
		}
	});
}
