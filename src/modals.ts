import {
	App,
	FuzzySuggestModal,
	Modal,
	Notice,
	Scope,
	SearchComponent,
	Setting,
	SuggestModal,
	TextComponent,
	type Command
} from 'obsidian';
import type RepeatLastCommands from './main.ts';
import { getConditions, getModalCmdVars, getCommandName } from './cmd-utils.ts';
import type { LastCommand } from './global.d.ts';

export class LastCommandsModal extends SuggestModal<LastCommand> {
	constructor(public plugin: RepeatLastCommands) {
		super(plugin.app);
		this.scope.register(['Alt'], 'I', (evt: KeyboardEvent) => {
			evt.preventDefault();
			const chooser = (this as any).chooser;
			const raw = chooser?.values?.[chooser.selectedItem];
			const selected: LastCommand | undefined = Array.isArray(raw)
				? raw
				: raw?.item;
			if (!selected) return false;

			void toggleExcludeFromTracking(this.plugin, selected[0], selected[1]).then(
				() => {
					const { instance } = getModalCmdVars(this.plugin);
					if (instance.recentCommands.length === 0) {
						this.close();
					} else {
						(this as any).updateSuggestions?.();
					}
				}
			);
			return false;
		});
	}

	onOpen(): void {
		super.onOpen();
		this.plugin.uiManager.addInfoToLastCommands(this.modalEl);
	}

	getSuggestions(query: string): LastCommand[] {
		const { instance } = getModalCmdVars(this.plugin);
		// list of last command id used
		const lastCommands = instance.recentCommands;

		// Take the first N commands (most recent are at the beginning)
		const recentCommands = lastCommands.slice(0, this.plugin.settings.maxLastCmds);

		let lastCommandsArr = recentCommands.map((id: string) => {
			try {
				const command = this.plugin.app.commands.commands[id];
				const name = command ? command.name : id;
				return [id, name];
			} catch {
				return [id, id];
			}
		});

		return lastCommandsArr.filter((cmd: string[]) =>
			cmd[1].toLowerCase().includes(query.toLowerCase())
		);
	}

	renderSuggestion(cmd: LastCommand, el: HTMLElement): void {
		if (cmd[1].includes(':')) {
			const [name, command] = cmd[1].toString().split(':');
			el.createEl(
				'div',
				{
					cls: 'cmd-suggest'
				},
				(cont) => {
					cont.createEl('span', {
						text: `${name}:`,
						cls: 'cmd-suggest-name'
					});
					cont.createEl('span', {
						text: `${command}`,
						cls: 'cmd-suggest-cmd'
					});
				}
			);
		} else {
			el.createEl('div', { text: `${cmd[1]}`, cls: 'cmd-alone' });
		}
	}

	onChooseSuggestion(cmd: LastCommand): void {
		const commandId = cmd[0];
		// Execute the selected command directly
		this.plugin.app.commands.executeCommandById(commandId);

		const { instance } = getModalCmdVars(this.plugin);
		// Remove the command if it already exists in the list of recent commands
		const index = instance.recentCommands.indexOf(commandId);
		if (index > -1) {
			instance.recentCommands.splice(index, 1);
		}
		// Add the command at the beginning of the list (most recent)
		instance.recentCommands.unshift(commandId);
	}
}

function parseAliasName(rawName: string): { alias: string; originalName: string } {
	const match = rawName.match(/^\[(.*?)\]\s*(.*)$/);
	return match
		? { alias: match[1], originalName: match[2] }
		: { alias: '', originalName: rawName };
}

function buildManageModalLayout(
	contentEl: HTMLElement,
	options: {
		searchValue: string;
		searchPlaceholder: string;
		onSearch: (value: string, listEl: HTMLElement) => void;
		listCls?: string;
		primaryAction?: { label: string; onClick: () => void };
		bulkLabel: string;
		bulkWarning?: boolean;
		onBulkClick: () => Promise<void>;
	}
): { listEl: HTMLElement; bulkBtn: HTMLButtonElement } {
	const headerEl = contentEl.createEl('div', { cls: 'rlc-manage-modal-header' });
	const listEl = contentEl.createEl('div', {
		cls: options.listCls
			? `rlc-manage-modal-list ${options.listCls}`
			: 'rlc-manage-modal-list'
	});

	new Setting(headerEl).addSearch((search: SearchComponent) => {
		search
			.setValue(options.searchValue)
			.setPlaceholder(options.searchPlaceholder)
			.onChange((value) => options.onSearch(value, listEl));
	});

	const footerEl = contentEl.createEl('div', { cls: 'rlc-manage-modal-footer' });
	let bulkBtn!: HTMLButtonElement;
	const footerSetting = new Setting(footerEl);
	if (options.primaryAction) {
		const action = options.primaryAction;
		footerSetting.addButton((btn) => {
			btn.setButtonText(action.label).setCta().onClick(action.onClick);
		});
	}
	footerSetting.addButton((btn) => {
		bulkBtn = btn.buttonEl;
		btn.setButtonText(options.bulkLabel);
		if (options.bulkWarning) {
			btn.setWarning();
		}
		btn.onClick(options.onBulkClick);
	});

	return { listEl, bulkBtn };
}

export class AliasModal extends Modal {
	result = '';
	constructor(
		app: App,
		public plugin: RepeatLastCommands,
		public selectedItem: number,
		public onSubmit: (result: string) => void
	) {
		super(app);
		this.scope = new Scope(this.scope);
		this.scope.register([], 'Enter', (evt: KeyboardEvent) => {
			if (evt.target instanceof HTMLButtonElement) {
				return;
			}
			this.close();
			this.onSubmit(this.result);
			return false;
		});
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		const { chooser, aliases } = getConditions(this.plugin);
		const selectedEntry = chooser.values?.[this.selectedItem]?.item;
		const rawName = selectedEntry?.name ?? '';
		const selectedId = selectedEntry?.id;
		const hasAlias = Boolean(selectedId && aliases[selectedId]);
		const { alias: existingAlias, originalName: baseName } = hasAlias
			? parseAliasName(rawName)
			: { alias: '', originalName: rawName };

		this.result = existingAlias;
		this.titleEl.setText(hasAlias ? 'Edit alias' : 'Define an alias');
		contentEl.setText(`for: "${baseName}"`);

		// Create the input field
		const input = new TextComponent(contentEl)
			.setPlaceholder('Enter alias text here')
			.setValue(existingAlias)
			.onChange((value) => {
				this.result = value;
			});
		const eL = input.inputEl;
		eL.addClass('alias-input');
		eL.size = 42;
		eL.focus();
		if (existingAlias) {
			eL.select();
		}

		const actions = new Setting(contentEl);
		if (hasAlias) {
			actions.addButton((btn) =>
				btn
					.setButtonText('Delete')
					.setWarning()
					.onClick(() => {
						this.close();
						this.onSubmit('');
					})
			);
		}
		actions.addButton((btn) =>
			btn
				.setButtonText(hasAlias ? 'Save' : 'Submit')
				.setCta()
				.onClick(() => {
					this.close();
					this.onSubmit(this.result);
				})
		);
	}

	onClose(): void {
		const { contentEl } = this;
		contentEl.empty();
	}
}

export class AliasManagementModal extends Modal {
	private hasChanges = false;
	private searchQuery = '';
	private editingCommandId: string | null = null;
	private editScope: Scope | null = null;
	private deleteAllBtn?: HTMLButtonElement;

	constructor(
		app: App,
		public plugin: RepeatLastCommands,
		public onChangesSaved?: () => void
	) {
		super(app);
	}

	private popEditScope(): void {
		if (this.editScope) {
			this.app.keymap.popScope(this.editScope);
			this.editScope = null;
		}
	}

	private pushEditScope(onCancel: () => void): void {
		this.popEditScope();
		const scope = new Scope(this.scope);
		scope.register([], 'Escape', () => {
			onCancel();
			return false;
		});
		this.editScope = scope;
		this.app.keymap.pushScope(scope);
	}

	onOpen(): void {
		this.render();
	}

	private render(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('rlc-manage-modal-content');

		this.titleEl.setText('Manage command aliases');

		const entries = Object.entries(this.plugin.settings.aliases ?? {});
		if (entries.length === 0) {
			contentEl.createEl('p', {
				text: 'No aliases have been created yet. You can create aliases from the command palette using Alt+A.'
			});
			return;
		}

		const { listEl, bulkBtn } = buildManageModalLayout(contentEl, {
			searchValue: this.searchQuery,
			searchPlaceholder: 'Search aliases...',
			onSearch: (value, list) => {
				this.searchQuery = value;
				this.renderList(list);
			},
			bulkLabel: `Delete all (${entries.length})`,
			bulkWarning: true,
			onBulkClick: async () => {
				const currentEntries = Object.entries(
					this.plugin.settings.aliases ?? {}
				);
				const confirmed = await openConfirmModal(
					this.app,
					`Delete all ${currentEntries.length} aliases?`
				);
				if (!confirmed) return;

				for (const [commandId, aliasData] of currentEntries) {
					const { originalName } = parseAliasName(aliasData.name);
					const command = this.plugin.app.commands.commands[commandId];
					if (command) {
						command.name = originalName;
					}
				}

				this.plugin.settings.aliases = {};
				await this.plugin.saveSettings();
				this.hasChanges = true;
				this.editingCommandId = null;
				this.close();
			}
		});
		this.deleteAllBtn = bulkBtn;
		this.renderList(listEl);
	}

	private async syncAfterMutation(listEl: HTMLElement): Promise<void> {
		await this.plugin.saveSettings();
		this.hasChanges = true;
		this.editingCommandId = null;
		this.popEditScope();

		const remaining = Object.keys(this.plugin.settings.aliases).length;
		if (remaining === 0) {
			this.close();
		} else {
			if (this.deleteAllBtn) {
				this.deleteAllBtn.setText(`Delete all (${remaining})`);
			}
			this.renderList(listEl);
		}
	}

	private renderList(listEl: HTMLElement): void {
		this.popEditScope();
		listEl.empty();
		const entries = Object.entries(this.plugin.settings.aliases ?? {});
		const filtered = entries.filter(([, aliasData]) =>
			fuzzyMatch(this.searchQuery, aliasData.name)
		);

		if (filtered.length === 0) {
			listEl.createEl('p', { text: 'No matching aliases.' });
			return;
		}

		for (const [commandId, aliasData] of filtered) {
			const { alias: currentAlias, originalName } = parseAliasName(aliasData.name);

			if (this.editingCommandId === commandId) {
				this.pushEditScope(() => {
					this.editingCommandId = null;
					this.renderList(listEl);
				});

				let draftValue = currentAlias;
				const saveEdit = async (): Promise<void> => {
					const trimmed = draftValue.trim();
					const command = this.plugin.app.commands.commands[commandId];

					if (trimmed === '') {
						delete this.plugin.settings.aliases[commandId];
						if (command) {
							command.name = originalName;
						}
					} else {
						const updatedName = `[${trimmed}] ${originalName}`;
						this.plugin.settings.aliases[commandId] = { name: updatedName };
						if (command) {
							command.name = updatedName;
						}
					}

					await this.syncAfterMutation(listEl);
				};

				new Setting(listEl)
					.setName(originalName)
					.addText((text) => {
						text.setValue(currentAlias)
							.setPlaceholder('Enter alias')
							.onChange((value) => {
								draftValue = value;
							});
						text.inputEl.addEventListener('keydown', (evt: KeyboardEvent) => {
							if (evt.key === 'Enter') {
								evt.preventDefault();
								evt.stopPropagation();
								void saveEdit();
							}
						});
						// Focus and select after mounting
						setTimeout(() => {
							text.inputEl.focus();
							text.inputEl.select();
						}, 0);
					})
					.addExtraButton((btn) =>
						btn
							.setIcon('checkmark')
							.setTooltip('Save alias')
							.onClick(() => {
								void saveEdit();
							})
					)
					.addExtraButton((btn) =>
						btn
							.setIcon('cross')
							.setTooltip('Cancel')
							.onClick(() => {
								this.editingCommandId = null;
								this.renderList(listEl);
							})
					);
			} else {
				new Setting(listEl)
					.setName(aliasData.name)
					.setDesc(`Original: ${originalName}`)
					.addExtraButton((btn) =>
						btn
							.setIcon('pencil')
							.setTooltip('Edit this alias')
							.onClick(() => {
								this.editingCommandId = commandId;
								this.renderList(listEl);
							})
					)
					.addExtraButton((btn) =>
						btn
							.setIcon('trash')
							.setTooltip('Remove this alias')
							.onClick(async () => {
								delete this.plugin.settings.aliases[commandId];
								const command =
									this.plugin.app.commands.commands[commandId];
								if (command) {
									command.name = originalName;
								}
								await this.syncAfterMutation(listEl);
							})
					);
			}
		}
	}

	onClose(): void {
		this.popEditScope();
		const { contentEl } = this;
		contentEl.empty();
		if (this.hasChanges) {
			this.onChangesSaved?.();
		}
	}
}

function fuzzyMatch(query: string, text: string): boolean {
	if (!query) return true;
	const q = query.toLowerCase();
	const t = text.toLowerCase();
	let qi = 0;
	for (let i = 0; i < t.length && qi < q.length; i++) {
		if (t[i] === q[qi]) qi++;
	}
	return qi === q.length;
}

class ConfirmModal extends Modal {
	private confirm(confirmed: boolean): void {
		this.callback(confirmed);
		this.close();
	}
	constructor(
		app: App,
		public message: string,
		public callback: (confirmed: boolean) => void
	) {
		super(app);
		this.scope = new Scope(this.scope);
		this.scope.register([], 'Enter', () => this.confirm(true));
	}
	onOpen(): void {
		this.contentEl.empty();
		this.contentEl.createEl('p').setText(this.message);
		new Setting(this.contentEl)
			.addButton((b) =>
				b
					.setIcon('checkmark')
					.setCta()
					.onClick(() => this.confirm(true))
			)
			.addExtraButton((b) => b.setIcon('cross').onClick(() => this.confirm(false)));
	}
	onClose(): void {
		this.contentEl.empty();
	}
}

async function openConfirmModal(app: App, message: string): Promise<boolean> {
	return new Promise((resolve) => new ConfirmModal(app, message, resolve).open());
}

export class ExcludedCommandsModal extends Modal {
	private hasChanges = false;
	private searchQuery = '';
	private restoreAllBtn?: HTMLButtonElement;

	constructor(
		app: App,
		public plugin: RepeatLastCommands,
		public paletteModal?: any,
		public onChangesSaved?: () => void
	) {
		super(app);
	}

	onOpen(): void {
		this.render();
	}

	private render(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('rlc-manage-modal-content');
		this.titleEl.setText('Manage hidden commands');

		const excluded = this.plugin.settings.excludeCommands;

		if (excluded.length === 0) {
			contentEl.createEl('p', {
				text: 'No commands have been hidden yet. You can hide commands from the command palette using Alt+-.'
			});
			return;
		}

		const { listEl, bulkBtn } = buildManageModalLayout(contentEl, {
			searchValue: this.searchQuery,
			searchPlaceholder: 'Search hidden commands...',
			onSearch: (value, list) => {
				this.searchQuery = value;
				this.renderList(list);
			},
			listCls: 'excluded-list',
			bulkLabel: `Restore all (${excluded.length})`,
			onBulkClick: async () => {
				const count = this.plugin.settings.excludeCommands.length;
				const confirmed = await openConfirmModal(
					this.app,
					`Restore all ${count} hidden commands?`
				);
				if (!confirmed) return;
				this.plugin.settings.excludeCommands = [];
				await this.plugin.saveSettings();
				this.hasChanges = true;
				this.close();
			}
		});
		this.restoreAllBtn = bulkBtn;
		this.renderList(listEl);
	}

	private renderList(listEl: HTMLElement): void {
		listEl.empty();
		const excluded = this.plugin.settings.excludeCommands;
		const filtered = excluded.filter((id) =>
			fuzzyMatch(this.searchQuery, getCommandName(this.plugin.app, id))
		);

		if (filtered.length === 0) {
			listEl.createEl('p', { text: 'No matching commands.' });
			return;
		}

		for (const commandId of filtered) {
			new Setting(listEl)
				.setName(getCommandName(this.plugin.app, commandId))
				.addExtraButton((btn) =>
					btn
						.setIcon('eye')
						.setTooltip('Restore this command')
						.onClick(async () => {
							this.plugin.settings.excludeCommands =
								this.plugin.settings.excludeCommands.filter(
									(id) => id !== commandId
								);
							await this.plugin.saveSettings();
							this.hasChanges = true;
							const remaining = this.plugin.settings.excludeCommands.length;
							if (remaining === 0) {
								this.close();
							} else {
								if (this.restoreAllBtn) {
									this.restoreAllBtn.setText(
										`Restore all (${remaining})`
									);
								}
								this.renderList(listEl);
							}
						})
				);
		}
	}

	onClose(): void {
		this.contentEl.empty();
		if (this.hasChanges) {
			this.onChangesSaved?.();
			if (this.paletteModal) {
				this.paletteModal.close();
				this.plugin.app.commands.executeCommandById('command-palette:open');
			}
		}
	}
}

class CommandPickerModal extends FuzzySuggestModal<Command> {
	constructor(
		app: App,
		private excludedIds: Set<string>,
		private onChoose: (command: Command) => void | Promise<void>
	) {
		super(app);
		this.setPlaceholder('Select a command to exclude from tracking...');
	}

	getItems(): Command[] {
		return Object.values(this.app.commands.commands)
			.filter(
				(cmd) =>
					!this.excludedIds.has(cmd.id) &&
					cmd.id !== 'command-palette:open' &&
					!cmd.id.startsWith('repeat-last-commands:')
			)
			.sort((a, b) => a.name.localeCompare(b.name));
	}

	getItemText(item: Command): string {
		return item.name;
	}

	onChooseItem(item: Command): void {
		void this.onChoose(item);
	}
}

export class ExcludedTrackingModal extends Modal {
	private searchQuery = '';
	private hasChanges = false;
	private removeAllBtn: HTMLButtonElement | null = null;

	constructor(
		app: App,
		public plugin: RepeatLastCommands,
		public onChangesSaved?: () => void
	) {
		super(app);
	}

	onOpen(): void {
		this.render();
	}

	private openPicker(): void {
		new CommandPickerModal(
			this.app,
			new Set(this.plugin.settings.userExcludedIDs),
			async (cmd) => {
				if (!this.plugin.settings.userExcludedIDs.includes(cmd.id)) {
					this.plugin.settings.userExcludedIDs.push(cmd.id);
					await this.plugin.saveSettings();
					this.hasChanges = true;
					this.render();
				}
			}
		).open();
	}

	private render(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('rlc-manage-modal-content');
		this.titleEl.setText('Excluded from last command(s) tracking');

		const excluded = this.plugin.settings.userExcludedIDs;

		if (excluded.length === 0) {
			contentEl.createEl('p', {
				text: 'No commands are excluded from last command(s) tracking yet.'
			});
			new Setting(contentEl).addButton((btn) => {
				btn.setButtonText('Add command')
					.setCta()
					.onClick(() => this.openPicker());
			});
			return;
		}

		const { listEl, bulkBtn } = buildManageModalLayout(contentEl, {
			searchValue: this.searchQuery,
			searchPlaceholder: 'Search excluded commands...',
			onSearch: (value, list) => {
				this.searchQuery = value;
				this.renderList(list);
			},
			primaryAction: {
				label: 'Add command',
				onClick: () => this.openPicker()
			},
			bulkLabel: `Remove all (${excluded.length})`,
			bulkWarning: true,
			onBulkClick: async () => {
				const count = this.plugin.settings.userExcludedIDs.length;
				const confirmed = await openConfirmModal(
					this.app,
					`Remove all ${count} excluded commands from tracking exclusions?`
				);
				if (!confirmed) return;
				this.plugin.settings.userExcludedIDs = [];
				await this.plugin.saveSettings();
				this.hasChanges = true;
				this.close();
			}
		});
		this.removeAllBtn = bulkBtn;
		this.renderList(listEl);
	}

	private renderList(listEl: HTMLElement): void {
		listEl.empty();
		const excluded = this.plugin.settings.userExcludedIDs;
		const filtered = excluded.filter((id) =>
			fuzzyMatch(this.searchQuery, getCommandName(this.plugin.app, id))
		);

		if (filtered.length === 0) {
			listEl.createEl('p', { text: 'No matching commands.' });
			return;
		}

		for (const commandId of filtered) {
			new Setting(listEl)
				.setName(getCommandName(this.plugin.app, commandId))
				.addExtraButton((btn) =>
					btn
						.setIcon('trash')
						.setTooltip('Remove from exclusions')
						.onClick(async () => {
							this.plugin.settings.userExcludedIDs =
								this.plugin.settings.userExcludedIDs.filter(
									(id) => id !== commandId
								);
							await this.plugin.saveSettings();
							this.hasChanges = true;
							const remaining =
								this.plugin.settings.userExcludedIDs.length;
							if (remaining === 0) {
								this.close();
							} else {
								if (this.removeAllBtn) {
									this.removeAllBtn.setText(
										`Remove all (${remaining})`
									);
								}
								this.renderList(listEl);
							}
						})
				);
		}
	}

	onClose(): void {
		this.contentEl.empty();
		if (this.hasChanges) {
			this.onChangesSaved?.();
		}
	}
}

export async function toggleExcludeFromTracking(
	plugin: RepeatLastCommands,
	commandId: string,
	commandName: string
): Promise<boolean> {
	const excluded = plugin.settings.userExcludedIDs;
	const existingIndex = excluded.indexOf(commandId);

	if (existingIndex > -1) {
		excluded.splice(existingIndex, 1);
		await plugin.saveSettings();
		new Notice(`Included again in last command(s): ${commandName}`);
		return false;
	}

	excluded.push(commandId);
	const { instance } = getModalCmdVars(plugin);
	const recentIdx = instance.recentCommands.indexOf(commandId);
	if (recentIdx > -1) {
		instance.recentCommands.splice(recentIdx, 1);
	}
	await plugin.saveSettings();
	new Notice(`Excluded from last command(s): ${commandName}`);
	return true;
}

export async function hideCmd(
	plugin: RepeatLastCommands,
	selectedItem: number,
	chooser: any
): Promise<void> {
	const id = chooser.values[selectedItem].item.id;

	if (!plugin.settings.excludeCommands.includes(id)) {
		plugin.settings.excludeCommands.push(id);
	}

	await plugin.saveSettings();
}
