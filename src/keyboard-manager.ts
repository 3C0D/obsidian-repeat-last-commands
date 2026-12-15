import type RepeatLastCommands from './main.ts';
import {
	addAlias,
	getConditions,
	getModalCmdVars,
	getBackSelection,
	getBackSelectionById
} from './cmd-utils.ts';
import {
	AliasModal,
	hideCmd,
	ExcludedCommandsModal,
	toggleExcludeFromTracking
} from './modals.ts';
import type {
	CommandPaletteModal,
	CommandPalettePlugin,
	CommandPalettePluginInstance,
	HotkeysSettingTab
} from 'obsidian-typings';
import type { Scope } from 'obsidian';

export class KeyboardManager {
	constructor(private plugin: RepeatLastCommands) {}

	public registerKeyBindings(): void {
		const { modal, instance, cmdPalette } = getModalCmdVars(this.plugin);
		const { scope } = modal;

		this.registerPinCommand(scope, modal, instance, cmdPalette);
		this.registerAliasCommand(scope);
		this.registerShowCommand(scope, modal);
		this.registerHideCommand(scope, modal);
		this.registerExcludeTrackingCommand(scope, modal);
		this.registerHotkeyCommand(scope, modal);
	}

	private registerPinCommand(
		scope: Scope,
		modal: CommandPaletteModal,
		instance: CommandPalettePluginInstance,
		cmdPalette: CommandPalettePlugin | null
	): void {
		scope.keys.push({
			key: 'P',
			modifiers: 'Alt',
			scope: scope.keys[0].scope,
			func: async (evt: KeyboardEvent) => {
				evt?.preventDefault();
				const { values, chooser } = getConditions(this.plugin);
				const selectedItem = chooser.selectedItem;
				const selectedId = values?.[selectedItem]?.item.id;

				if (!selectedId) {
					return;
				}

				// Initialize pinned array if no commands have been pinned yet
				if (!instance.options) {
					return;
				}
				if (!Array.isArray(instance.options.pinned)) {
					instance.options.pinned = [];
				}

				// Toggle pinned status
				if (instance.options.pinned.includes(selectedId)) {
					instance.options.pinned = instance.options.pinned.filter(
						(id: string) => id !== selectedId
					);
				} else {
					instance.options.pinned.push(selectedId);
				}

				// Save using the plugin's command palette instance
				if (cmdPalette) {
					instance.saveSettings(cmdPalette);
				}

				// Update view
				modal.close();
				this.plugin.app.commands.executeCommandById('command-palette:open');

				const { values: newValues, chooser: newChooser } = getConditions(
					this.plugin
				);
				await getBackSelectionById(newChooser, newValues, selectedId);
			}
		});
	}

	private registerAliasCommand(scope: Scope): void {
		scope.keys.push({
			key: 'A',
			modifiers: 'Alt',
			scope: scope.keys[0].scope,
			func: (evt: KeyboardEvent) => {
				evt?.preventDefault();
				const { chooser } = getConditions(this.plugin);
				const selectedItem = chooser.selectedItem;

				new AliasModal(
					this.plugin.app,
					this.plugin,
					selectedItem,
					async (result) => {
						await addAlias(this.plugin, result, selectedItem);
						await getBackSelection(chooser, selectedItem);
					}
				).open();
			}
		});
	}

	private registerShowCommand(scope: Scope, modal: CommandPaletteModal): void {
		scope.keys.push({
			key: '+',
			modifiers: 'Alt',
			scope: scope.keys[0].scope,
			func: (evt: KeyboardEvent) => {
				evt?.preventDefault();
				// Open the excluded commands modal without closing the palette
				new ExcludedCommandsModal(this.plugin.app, this.plugin, modal).open();
			}
		});
	}

	private registerHideCommand(scope: Scope, modal: CommandPaletteModal): void {
		scope.keys.push({
			key: '-',
			modifiers: 'Alt',
			scope: scope.keys[0].scope,
			func: async (evt: KeyboardEvent) => {
				evt?.preventDefault();
				const { values, chooser } = getConditions(this.plugin);
				const selectedItem = chooser.selectedItem;

				// Store the ID of the next command (if it exists)
				let nextItemId: string | undefined;
				if (values) {
					nextItemId =
						selectedItem < values.length - 1
							? values[selectedItem + 1]?.item.id
							: values[selectedItem]?.item.id;
				} else {
					nextItemId = undefined;
				}

				await hideCmd(this.plugin, selectedItem, chooser);
				modal.close();
				this.plugin.app.commands.executeCommandById('command-palette:open');

				// Wait for the palette to reopen and select the next command
				setTimeout(async () => {
					const { values: newValues, chooser: newChooser } = getConditions(
						this.plugin
					);
					await getBackSelectionById(newChooser, newValues, nextItemId);
				}, 50);
			}
		});
	}

	private registerExcludeTrackingCommand(
		scope: Scope,
		modal: CommandPaletteModal
	): void {
		scope.keys.push({
			key: 'I',
			modifiers: 'Alt',
			scope: scope.keys[0].scope,
			func: (evt: KeyboardEvent) => {
				evt?.preventDefault();
				evt?.stopPropagation();
				const { values, chooser } = getConditions(this.plugin);
				const selectedItem = chooser.selectedItem;
				const item = values?.[selectedItem]?.item;
				if (!item) {
					return false;
				}
				const selectedId = item.id;

				void (async () => {
					await toggleExcludeFromTracking(this.plugin, selectedId, item.name);
					modal.updateSuggestions();
					const { values: newValues, chooser: newChooser } = getConditions(
						this.plugin
					);
					await getBackSelectionById(newChooser, newValues, selectedId);
				})();

				return false;
			}
		});
	}

	private registerHotkeyCommand(scope: Scope, modal: CommandPaletteModal): void {
		scope.keys.push({
			key: 'H',
			modifiers: 'Alt',
			scope: scope.keys[0].scope,
			func: (evt: KeyboardEvent) => {
				evt?.preventDefault();
				const { values, chooser } = getConditions(this.plugin);
				const selectedItem = chooser.selectedItem;
				const selectedName = values?.[selectedItem]?.item.name;
				if (!selectedName) {
					return;
				}

				modal.close();

				const setting = this.plugin.app.setting;
				setting.open();
				setting.openTabById('hotkeys');
				const tab = setting.activeTab as
					| (HotkeysSettingTab & { setQuery?: (query: string) => void })
					| null;
				if (typeof tab?.setQuery === 'function') {
					tab.setQuery(selectedName);
				}

				const oldOnClose = setting.onClose;
				setting.onClose = (): void => {
					setting.onClose = oldOnClose;
					oldOnClose?.call(setting);
					setTimeout(() => {
						this.plugin.app.commands.executeCommandById(
							'command-palette:open'
						);
					}, 0);
				};
			}
		});
	}
}
