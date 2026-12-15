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
	private registeredKeys: Array<{ scope: Scope; entry: any }> = [];

	constructor(private plugin: RepeatLastCommands) {}

	private addPaletteKey(
		scope: Scope,
		key: string,
		handler: (evt: KeyboardEvent) => void
	): void {
		const entry = {
			key,
			modifiers: 'Alt',
			scope: scope.keys[0]?.scope ?? scope,
			func: (evt: KeyboardEvent) => {
				evt?.preventDefault();
				evt?.stopPropagation();
				handler(evt);
				return false;
			}
		};
		scope.keys.push(entry as any);
		this.registeredKeys.push({ scope, entry });
	}

	public registerKeyBindings(): void {
		this.unregisterKeyBindings();
		const { modal, instance, cmdPalette } = getModalCmdVars(this.plugin);
		const { scope } = modal;

		this.registerPinCommand(scope, modal, instance, cmdPalette);
		this.registerAliasCommand(scope);
		this.registerShowCommand(scope, modal);
		this.registerHideCommand(scope, modal);
		this.registerExcludeTrackingCommand(scope, modal);
		this.registerHotkeyCommand(scope, modal);
	}

	public unregisterKeyBindings(): void {
		for (const { scope, entry } of this.registeredKeys) {
			const idx = scope.keys.indexOf(entry);
			if (idx > -1) {
				scope.keys.splice(idx, 1);
			}
		}
		this.registeredKeys = [];
	}

	private registerPinCommand(
		scope: Scope,
		modal: CommandPaletteModal,
		instance: CommandPalettePluginInstance,
		cmdPalette: CommandPalettePlugin | null
	): void {
		this.addPaletteKey(scope, 'P', () => {
			void (async () => {
				const { values, chooser } = getConditions(this.plugin);
				const selectedItem = chooser.selectedItem;
				const selectedId = values?.[selectedItem]?.item.id;

				if (!selectedId || !instance.options) {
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
			})();
		});
	}

	private registerAliasCommand(scope: Scope): void {
		this.addPaletteKey(scope, 'A', () => {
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
		});
	}

	private registerShowCommand(scope: Scope, modal: CommandPaletteModal): void {
		this.addPaletteKey(scope, '+', () => {
			// Open the excluded commands modal without closing the palette
			new ExcludedCommandsModal(this.plugin.app, this.plugin, modal).open();
		});
	}

	private registerHideCommand(scope: Scope, modal: CommandPaletteModal): void {
		this.addPaletteKey(scope, '-', () => {
			void (async () => {
				const { values, chooser } = getConditions(this.plugin);
				const selectedItem = chooser.selectedItem;

				// Store the ID of the next command (if it exists)
				let nextItemId: string | undefined;
				if (values) {
					nextItemId =
						selectedItem < values.length - 1
							? values[selectedItem + 1]?.item.id
							: values[selectedItem]?.item.id;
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
			})();
		});
	}

	private registerExcludeTrackingCommand(
		scope: Scope,
		modal: CommandPaletteModal
	): void {
		this.addPaletteKey(scope, 'I', () => {
			const { values, chooser } = getConditions(this.plugin);
			const selectedItem = chooser.selectedItem;
			const item = values?.[selectedItem]?.item;
			if (!item) {
				return;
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
		});
	}

	private registerHotkeyCommand(scope: Scope, modal: CommandPaletteModal): void {
		this.addPaletteKey(scope, 'H', () => {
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
					this.plugin.app.commands.executeCommandById('command-palette:open');
				}, 0);
			};
		});
	}
}
