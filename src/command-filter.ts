import { setIcon, type Command, type FuzzyMatch } from 'obsidian';
import { around } from 'monkey-around';
import type RepeatLastCommands from './main.ts';
import { getModalCmdVars } from './cmd-utils.ts';
import { shouldExcludeCommand } from './palette.ts';

function isUserExcludedFromTracking(
	plugin: RepeatLastCommands,
	commandId: string
): boolean {
	return plugin.settings.userExcludedIDs.some(
		(excludedId) => commandId === excludedId || commandId.startsWith(excludedId)
	);
}

function syncIgnoredFlair(el: HTMLElement, ignored: boolean): void {
	const existing = el.querySelector('.rlc-ignored-flair');
	if (!ignored) {
		existing?.remove();
		return;
	}
	if (existing) {
		return;
	}

	let aux = el.querySelector<HTMLElement>('.suggestion-aux');
	if (!aux) {
		el.addClass('mod-complex');
		aux = el.createDiv({ cls: 'suggestion-aux' });
	}
	const flair = aux.createSpan({
		cls: 'suggestion-flair rlc-ignored-flair',
		attr: { 'aria-label': 'Not in last command(s)' }
	});
	setIcon(flair, 'history');

	// Add a diagonal slash to the Lucide history SVG so it reads clearly as "not in history"
	const svg = flair.querySelector('svg');
	if (svg) {
		const slash = document.createElementNS('http://www.w3.org/2000/svg', 'line');
		slash.setAttribute('x1', '3');
		slash.setAttribute('y1', '3');
		slash.setAttribute('x2', '21');
		slash.setAttribute('y2', '21');
		svg.appendChild(slash);
	}
}

export function registerCommandFilter(plugin: RepeatLastCommands): () => void {
	const { settings } = plugin;

	const unpatchListCommands = around(plugin.app.commands.constructor.prototype, {
		listCommands(old: () => Command[]): () => Command[] {
			return function (this: any): Command[] {
				const commands: Command[] = old.call(this);

				// Filter excluded commands
				const filteredCommands = commands.filter(
					(command) => !settings.excludeCommands.includes(command.id)
				);

				// Apply aliases to command names
				if (settings.aliases && Object.keys(settings.aliases).length > 0) {
					filteredCommands.forEach((command) => {
						const alias = settings.aliases[command.id];
						if (alias?.name) {
							command.name = alias.name;
						}
					});
				}

				try {
					const { instance } = getModalCmdVars(plugin);
					// Filter out plugin commands and user excluded commands from recent commands
					if (instance.recentCommands) {
						instance.recentCommands = instance.recentCommands.filter(
							(id: string) => !shouldExcludeCommand(settings, id)
						);
					}
				} catch (error) {
					console.debug('Command palette not available', error);
				}

				return filteredCommands;
			};
		}
	});

	let unpatchRenderSuggestion: (() => void) | null = null;
	try {
		const { modal } = getModalCmdVars(plugin);
		const modalProto = Object.getPrototypeOf(modal);
		if (modalProto && typeof modalProto.renderSuggestion === 'function') {
			unpatchRenderSuggestion = around(modalProto, {
				renderSuggestion(
					old: (match: FuzzyMatch<Command>, el: HTMLElement) => void
				) {
					return function (
						this: any,
						match: FuzzyMatch<Command>,
						el: HTMLElement
					): void {
						old.call(this, match, el);
						const commandId = match?.item?.id;
						if (commandId) {
							syncIgnoredFlair(
								el,
								isUserExcludedFromTracking(plugin, commandId)
							);
						}
					};
				}
			});
		}
	} catch (error) {
		console.debug('Command palette modal not available for flair patch', error);
	}

	return () => {
		unpatchListCommands();
		unpatchRenderSuggestion?.();
	};
}
