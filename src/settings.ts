import { PluginSettingTab, Setting } from 'obsidian';
import type RepeatLastCommands from './main.ts';
import {
	AliasManagementModal,
	ExcludedCommandsModal,
	ExcludedTrackingModal
} from './modals.ts';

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

		new Setting(containerEl)
			.setName('Keep recent commands on restart')
			.setDesc(
				'Keep the recent commands history when Obsidian restarts (turn off to start with an empty history)'
			)
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.keepRecentCommands)
					.onChange(async (value) => {
						this.plugin.settings.keepRecentCommands = value;
						await this.plugin.saveSettings();
					});
			});

		const trackedExcludedCount = this.plugin.settings.userExcludedIDs.length;
		new Setting(containerEl)
			.setName('Excluded from Last Commands Tracking')
			.setDesc(
				'Choose commands that should not appear in your recent commands history'
			)
			.addButton((button) => {
				button
					.setButtonText(`Manage Excluded (${trackedExcludedCount})`)
					.onClick(() => {
						new ExcludedTrackingModal(this.plugin.app, this.plugin, () =>
							this.display()
						).open();
					});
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
