import type RepeatLastCommands from './main.ts';
import { getModalCmdVars } from './cmd-utils.ts';
import {
	cleanupHoverPreview,
	markExternalFiles,
	setupHoverPreview
} from './switcher.ts';

/**
 * Manages UI-related functionality for the plugin
 */
export class UIManager {
	private plugin: RepeatLastCommands;

	constructor(plugin: RepeatLastCommands) {
		this.plugin = plugin;
	}

	/**
	 * Prepends custom shortcut instructions to a prompt modal, creating the
	 * native .prompt-instructions container if absent
	 */
	private addInstructions(
		modalEl: HTMLElement,
		markerClass: string,
		shortcuts: {
			mod?: string;
			keys?: { text: string; color?: string }[];
			label: string;
		}[]
	): void {
		let instructionsEl = modalEl.querySelector(
			'.prompt-instructions'
		) as HTMLElement | null;
		if (!instructionsEl) {
			instructionsEl = document.createElement('div');
			instructionsEl.className = 'prompt-instructions';
			modalEl.appendChild(instructionsEl);
		}
		const instructions = instructionsEl;
		if (!instructions.querySelector(`.${markerClass}`)) {
			shortcuts.forEach(({ mod, keys, label }) => {
				const div = document.createElement('div');
				div.className = `prompt-instruction ${markerClass}`;

				if (mod || keys?.length) {
					const cmdSpan = document.createElement('span');
					cmdSpan.className = 'prompt-instruction-command';
					cmdSpan.style.color = 'var(--interactive-accent)';
					cmdSpan.style.fontWeight = 'bold';
					if (mod) {
						cmdSpan.append(`${mod} `);
					}

					keys?.forEach(({ text, color }, idx) => {
						if (idx > 0) {
							const sep = document.createElement('span');
							sep.textContent = '/';
							sep.style.color = 'var(--text-muted)';
							sep.style.fontWeight = 'normal';
							cmdSpan.append(sep);
						}
						const keySpan = document.createElement('span');
						keySpan.textContent = text;
						if (color) {
							keySpan.style.color = color;
							keySpan.style.fontWeight = '800';
							keySpan.style.lineHeight = '1';
						}
						cmdSpan.append(keySpan);
					});

					div.append(cmdSpan);
				}

				const labelSpan = document.createElement('span');
				labelSpan.textContent = label;
				if (!mod && !keys?.length) {
					labelSpan.style.color = 'var(--text-muted)';
					labelSpan.style.fontStyle = 'italic';
				}

				div.append(labelSpan);
				instructions.prepend(div);
			});
		}
	}

	/**
	 * Removes injected palette instruction elements when the plugin unloads
	 */
	public cleanup(): void {
		try {
			const { modal } = getModalCmdVars(this.plugin);
			modal?.modalEl
				?.querySelectorAll('.palette-info')
				.forEach((el) => el.remove());
		} catch {
			// Ignore if command palette is not available
		}
	}

	/**
	 * Adds information text below the command palette
	 */
	public addInfoToPalette(): void {
		const { modal } = getModalCmdVars(this.plugin);
		if (!modal?.modalEl) {
			return;
		}
		this.addInstructions(modal.modalEl, 'palette-info', [
			{ label: '* more in settings' },
			{ mod: 'alt', keys: [{ text: 'h' }], label: 'edit hotkey' },
			{ mod: 'alt', keys: [{ text: 'i' }], label: 'not/in last cmd(s)*' },
			{
				mod: 'alt',
				keys: [
					{ text: '-', color: 'var(--text-error, var(--color-red))' },
					{ text: '+', color: 'var(--text-success, var(--color-green))' }
				],
				label: 'hide/show*'
			},
			{ mod: 'alt', keys: [{ text: 'p' }], label: 'pin' },
			{ mod: 'alt', keys: [{ text: 'a' }], label: 'alias*' }
		]);
	}

	/**
	 * Adds information text below the Last Commands modal
	 */
	public addInfoToLastCommands(modalEl: HTMLElement): void {
		this.addInstructions(modalEl, 'last-commands-info', [
			{ mod: 'alt', keys: [{ text: 'i' }], label: 'not in last cmd(s)' }
		]);
	}

	/**
	 * Adds information text and hover preview to the quick switcher
	 */
	public addInfoToSwitcher(modalEl: HTMLElement, switcherModal?: any): void {
		this.addInstructions(modalEl, 'switcher-info', [
			{ mod: 'alt', keys: [{ text: 's' }], label: 'preview' }
		]);
		markExternalFiles(modalEl);

		if (switcherModal?.scope && !modalEl.dataset.hoverSetup) {
			modalEl.dataset.hoverSetup = 'true';
			switcherModal.scope.register(['Alt'], 'S', () => {
				setupHoverPreview(this.plugin, modalEl, switcherModal);
				return false;
			});

			const resultsEl = modalEl.querySelector('.prompt-results');
			let resultsObserver: MutationObserver | null = null;
			if (resultsEl) {
				resultsObserver = new MutationObserver(() => markExternalFiles(modalEl));
				resultsObserver.observe(resultsEl, { childList: true });
			}

			// Cleanup when modal closes
			const closeObserver = new MutationObserver(() => {
				if (!document.body.contains(modalEl)) {
					closeObserver.disconnect();
					resultsObserver?.disconnect();
					cleanupHoverPreview();
					delete modalEl.dataset.hoverSetup;
				}
			});
			closeObserver.observe(document.body, { childList: true, subtree: true });
		}
	}
}
