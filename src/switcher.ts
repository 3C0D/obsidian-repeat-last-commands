import type RepeatLastCommands from './main.ts';
import { MarkdownView, Scope } from 'obsidian';

let activePreviewCleanup: (() => void) | null = null;

export function cleanupHoverPreview(): void {
	activePreviewCleanup?.();
	activePreviewCleanup = null;
}

function attachPreviewEscapeScope(
	plugin: RepeatLastCommands,
	modalEl: HTMLElement,
	switcherModal: any,
	popover: HTMLElement,
	hoverParent: any,
	targetEl: HTMLElement
): void {
	cleanupHoverPreview();

	const previewScope = new Scope(switcherModal?.scope);
	let cleaned = false;

	const dismissPopover = (): void => {
		// Notify Obsidian's hover target and hide its HoverPopover instance so it cannot re-appear
		targetEl.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
		targetEl.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
		hoverParent?.hoverPopover?.hide?.();
		document.querySelectorAll('.hover-popover').forEach((p) => p.remove());
	};

	const dismissObserver = new MutationObserver(() => {
		if (!document.body.contains(modalEl)) {
			dismissPopover();
			cleanup();
		} else if (!document.body.contains(popover)) {
			cleanup();
		}
	});

	const cleanup = (): void => {
		if (cleaned) return;
		cleaned = true;
		dismissObserver.disconnect();
		plugin.app.keymap.popScope(previewScope);
		if (activePreviewCleanup === cleanup) {
			activePreviewCleanup = null;
		}
	};

	previewScope.register([], 'Escape', () => {
		dismissPopover();
		cleanup();
		modalEl.querySelector<HTMLInputElement>('.prompt-input')?.focus();
		return false;
	});

	activePreviewCleanup = cleanup;
	plugin.app.keymap.pushScope(previewScope);
	dismissObserver.observe(document.body, { childList: true, subtree: true });
}

export function setupHoverPreview(
	plugin: RepeatLastCommands,
	modalEl: HTMLElement,
	switcherModal: any
): void {
	showPreviewForSelected(plugin, modalEl, switcherModal);

	modalEl.querySelectorAll<HTMLElement>('.suggestion-item').forEach((el) => {
		el.addEventListener('mouseover', (event: MouseEvent) => {
			if (!modalEl.dataset.previewActive) return;
			const path = el.querySelector('.suggestion-title')?.textContent?.trim();
			if (!path) return;
			const file =
				plugin.app.vault.getAbstractFileByPath(path) ??
				plugin.app.metadataCache.getFirstLinkpathDest(path, '');
			if (!file) return;
			const activeView = plugin.app.workspace.getActiveViewOfType(MarkdownView);
			plugin.app.workspace.trigger('hover-link', {
				event,
				source: 'switcher',
				hoverParent: activeView ?? switcherModal,
				targetEl: el,
				linktext: file.path,
				sourcePath: ''
			});
		});
	});
}

function showPreviewForSelected(
	plugin: RepeatLastCommands,
	modalEl: HTMLElement,
	switcherModal: any
): void {
	const selected = modalEl.querySelector<HTMLElement>('.suggestion-item.is-selected');
	const path = selected?.querySelector('.suggestion-title')?.textContent?.trim();
	if (!path || !selected) return;
	const file =
		plugin.app.vault.getAbstractFileByPath(path) ??
		plugin.app.metadataCache.getFirstLinkpathDest(path, '');
	if (!file) return;
	const activeView = plugin.app.workspace.getActiveViewOfType(MarkdownView);
	const hoverParent = activeView ?? switcherModal;

	// Cleanly hide any existing popover before triggering a new one
	cleanupHoverPreview();
	hoverParent?.hoverPopover?.hide?.();
	document.querySelector('.hover-popover')?.remove();

	const rect = selected.getBoundingClientRect();
	const event = new MouseEvent('mouseover', {
		bubbles: true,
		cancelable: true,
		clientX: rect.right,
		clientY: rect.top + rect.height / 2
	});
	plugin.app.workspace.trigger('hover-link', {
		event,
		source: 'switcher',
		hoverParent,
		targetEl: selected,
		linktext: file.path,
		sourcePath: ''
	});

	const popoverObserver = new MutationObserver(() => {
		const popover = document.querySelector('.hover-popover') as HTMLElement;
		if (popover) {
			clearTimeout(safetyTimeout);
			popoverObserver.disconnect();
			attachPreviewEscapeScope(
				plugin,
				modalEl,
				switcherModal,
				popover,
				hoverParent,
				selected
			);
			setTimeout(() => {
				const p = document.querySelector('.hover-popover') as HTMLElement;
				if (!p) return;
				const modalRect = modalEl.getBoundingClientRect();
				p.style.position = 'fixed';
				p.style.left = `${modalRect.left + modalRect.width * 0.3}px`;
				p.style.top = `${modalRect.top + modalRect.height * 0.5 - p.offsetHeight * 0.5}px`;
				p.style.zIndex = '9999';
			}, 50);
		}
	});
	popoverObserver.observe(document.body, { childList: true, subtree: true });

	// Safety timeout to disconnect observer if popover never appears
	const safetyTimeout = setTimeout(() => popoverObserver.disconnect(), 3000);
}
