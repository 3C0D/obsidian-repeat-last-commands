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

		// Common settings shared by both Last command and Last commands
		new Setting(containerEl).setName('Repeat last command(s)').setHeading();

		new Setting(containerEl)
			.setName('If no last command(s), open command palette instead')
			.setDesc('Open the command palette when no recent commands are available')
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
			.setName('Excluded from last command(s) tracking')
			.setDesc(
				'Choose commands that should not appear in your recent commands history'
			)
			.addButton((button) => {
				button
					.setButtonText(`Manage excluded (${trackedExcludedCount})`)
					.onClick(() => {
						new ExcludedTrackingModal(this.plugin.app, this.plugin, () =>
							this.display()
						).open();
					});
			});

		// Settings specific to the single "Last command" action
		new Setting(containerEl).setName('Last command').setHeading();

		new Setting(containerEl)
			.setName('Notify last command')
			.setDesc(
				'Show a notification with the command name when repeating the last command'
			)
			.addToggle((toggle) => {
				toggle.setValue(this.plugin.settings.notify).onChange(async (value) => {
					this.plugin.settings.notify = value;
					await this.plugin.saveSettings();
				});
			});

		// Settings specific to the "Last commands" modal
		new Setting(containerEl).setName('Last commands (modal)').setHeading();

		new Setting(containerEl)
			.setName('Maximum commands to show')
			.setDesc(
				'Maximum number of recent commands to display in the last commands modal'
			)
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

		new Setting(containerEl).setName('Command palette management').setHeading();

		// Aliases management button
		const aliasCount = Object.keys(this.plugin.settings.aliases ?? {}).length;
		new Setting(containerEl)
			.setName('Manage command aliases')
			.setDesc(
				'Open a modal to view, edit, and remove command aliases created from the command palette'
			)
			.addButton((button) => {
				button.setButtonText(`Manage aliases (${aliasCount})`).onClick(() => {
					new AliasManagementModal(this.plugin.app, this.plugin, () =>
						this.display()
					).open();
				});
			});

		// Hidden commands management button
		new Setting(containerEl)
			.setName('Manage hidden commands')
			.setDesc(
				'Open a modal to search and restore commands hidden from the command palette'
			)
			.addButton((button) => {
				button
					.setButtonText(
						`Manage hidden (${this.plugin.settings.excludeCommands.length})`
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
