import { PluginSettingTab, Setting } from 'obsidian';
import type RepeatLastCommands from './main.ts';
import { AliasManagementModal, ExcludedCommandsModal } from './modals.ts';

export class RLCSettingTab extends PluginSettingTab {
	constructor(public plugin: RepeatLastCommands) {
		super(plugin.app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl('h3', { text: 'Repeat Last Commands Settings' });

		new Setting(containerEl)
			.setName('Number max of commands to show')
			.setDesc('Maximum number of recent commands to display in the modal')
			.addSlider((slider) => {
				slider
					.setLimits(2, 30, 1)
					.setValue(this.plugin.settings.maxLastCmds)
					.setDynamicTooltip()
					.onChange(async (value) => {
						this.plugin.settings.maxLastCmds = value;
						await this.plugin.saveSettings();
					});
			});

		new Setting(containerEl)
			.setName('Show command id (2nd line)')
			.setDesc('Display the command ID below each command name')
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.showCmdId)
					.onChange(async (value) => {
						this.plugin.settings.showCmdId = value;
						await this.plugin.saveSettings();
					});
			});

		new Setting(containerEl)
			.setName('Notify last command')
			.setDesc('Show notification when executing the last command')
			.addToggle((toggle) => {
				toggle.setValue(this.plugin.settings.notify).onChange(async (value) => {
					this.plugin.settings.notify = value;
					await this.plugin.saveSettings();
				});
			});

		new Setting(containerEl)
			.setName('If no last command(s), then open command palette instead')
			.setDesc('Open command palette when no recent commands are available')
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.ifNoCmdOpenPalette)
					.onChange(async (value) => {
						this.plugin.settings.ifNoCmdOpenPalette = value;
						await this.plugin.saveSettings();
					});
			});

		new Setting(containerEl)
			.setName('Include commands executed via shortcuts')
			.setDesc(
				'Track commands executed via keyboard shortcuts and gestures (recommended)'
			)
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.includeShortcuts)
					.onChange(async (value) => {
						this.plugin.settings.includeShortcuts = value;
						await this.plugin.saveSettings();
					});
			});

		const fragment = new DocumentFragment();
		fragment.createDiv({}, (div) => {
			div.innerHTML = `ex: 'workspace:copy-path'<br>
        Use command 'Copy last command ID', to get command IDs. Paste one command per line. Commands linked to this plugin are already excluded`;
		});

		new Setting(containerEl)
			.setName('Excluded commands from last commands tracking')
			.setDesc(fragment)
			.addTextArea((text) => {
				const excluded = this.plugin.settings.userExcludedIDs;
				text.setValue(excluded.join('\n'));
				text.inputEl.onblur = async (): Promise<void> => {
					const textArray = text.getValue()
						? text
								.getValue()
								.trim()
								.split('\n')
								.filter((id) => id.length > 0)
						: [];
					this.plugin.settings.userExcludedIDs = textArray;
					await this.plugin.saveSettings();
					this.display(); // Refresh to show updated hidden commands list
				};
				text.inputEl.setAttr('rows', 4);
				text.inputEl.setAttr('cols', 50);
			});

		containerEl.createEl('h3', { text: 'Command Palette Management' });

		// Aliases management button
		const aliasCount = Object.keys(this.plugin.settings.aliases ?? {}).length;
		new Setting(containerEl)
			.setName('Manage Command Aliases')
			.setDesc(
				'Open a modal to view, edit, and remove command aliases created from the command palette'
			)
			.addButton((button) => {
				button.setButtonText(`Manage Aliases (${aliasCount})`).onClick(() => {
					new AliasManagementModal(this.plugin.app, this.plugin, () =>
						this.display()
					).open();
				});
			});

		// Hidden commands management button
		new Setting(containerEl)
			.setName('Manage Hidden Commands')
			.setDesc(
				'Open a modal to search and restore commands hidden from the command palette'
			)
			.addButton((button) => {
				button
					.setButtonText(
						`Manage Hidden (${this.plugin.settings.excludeCommands.length})`
					)
					.onClick(() => {
						new ExcludedCommandsModal(
							this.plugin.app,
							this.plugin,
							undefined,
							() => this.display()
						).open();
					});
			});
	}
}
