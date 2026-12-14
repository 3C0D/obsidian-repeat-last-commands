import type RepeatLastCommands from './main.ts';
import { getModalCmdVars } from './cmd-utils.ts';
import { setupHoverPreview } from './switcher.ts';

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
		shortcuts: { key: string; label: string }[]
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
			shortcuts.forEach(({ key, label }) => {
				const div = document.createElement('div');
				div.className = `prompt-instruction ${markerClass}`;

				const keySpan = document.createElement('span');
				keySpan.className = 'prompt-instruction-command';
				keySpan.style.color = 'var(--interactive-accent)';
				keySpan.style.fontWeight = 'bold';
				keySpan.textContent = key;

				const labelSpan = document.createElement('span');
				labelSpan.textContent = label;

				div.append(keySpan, labelSpan);
				instructions.prepend(div);
			});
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
			{ key: 'ctrl+h', label: 'edit hotkey' },
			{ key: 'ctrl+-', label: 'hide' },
			{ key: 'ctrl++', label: 'show' },
			{ key: 'ctrl+p', label: 'pin' },
			{ key: 'ctrl+a', label: 'alias' }
		]);
	}

	/**
	 * Adds information text and hover preview to the quick switcher
	 */
	public addInfoToSwitcher(modalEl: HTMLElement, switcherModal?: any): void {
		this.addInstructions(modalEl, 'switcher-info', [
			{ key: 'ctrl+s', label: 'preview' }
		]);

		if (switcherModal?.scope && !modalEl.dataset.hoverSetup) {
			modalEl.dataset.hoverSetup = 'true';
			switcherModal.scope.register(['Ctrl'], 'S', () => {
				setupHoverPreview(this.plugin, modalEl, switcherModal);
				return false;
			});

			// Cleanup when modal closes
			const closeObserver = new MutationObserver(() => {
				if (!document.body.contains(modalEl)) {
					closeObserver.disconnect();
					delete modalEl.dataset.hoverSetup;
				}
			});
			closeObserver.observe(document.body, { childList: true, subtree: true });
		}
	}
}
