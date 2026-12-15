import type { RLCSettings } from './global.d.ts';

type ExclusionSettings = Pick<RLCSettings, 'excludeCommands' | 'userExcludedIDs'>;

/**
 * Splits a command name formatted as "[alias] Original name" into its parts
 */
export function parseAliasName(rawName: string): {
	alias: string;
	originalName: string;
} {
	const match = rawName.match(/^\[(.*?)\]\s*(.*)$/);
	return match
		? { alias: match[1], originalName: match[2] }
		: { alias: '', originalName: rawName };
}

/**
 * Removes any leading "[alias] " prefix from a command name
 */
export function stripAliasPrefix(rawName: string): string {
	return parseAliasName(rawName).originalName;
}

/**
 * Formats a command name with an optional alias (empty alias restores the original name)
 */
export function formatAliasName(alias: string, rawName: string): string {
	const trimmed = alias.trim();
	const originalName = stripAliasPrefix(rawName);
	return trimmed ? `[${trimmed}] ${originalName}` : originalName;
}

/**
 * Case-insensitive ordered subsequence match used by management modals
 */
export function fuzzyMatch(query: string, text: string): boolean {
	if (!query) return true;
	const q = query.toLowerCase();
	const t = text.toLowerCase();
	let qi = 0;
	for (let i = 0; i < t.length && qi < q.length; i++) {
		if (t[i] === q[qi]) qi++;
	}
	return qi === q.length;
}

/**
 * Splits "Plugin: Command name" on the first colon only so extra colons are preserved
 */
export function splitCommandDisplay(
	name: string
): { prefix: string; label: string } | null {
	const sepIdx = name.indexOf(':');
	if (sepIdx === -1) return null;
	return {
		prefix: name.slice(0, sepIdx),
		label: name.slice(sepIdx + 1)
	};
}

/**
 * Checks whether a command ID matches the user's Last command(s) exclusion list
 */
export function isUserExcludedFromTracking(
	settings: Pick<RLCSettings, 'userExcludedIDs'>,
	commandId: string
): boolean {
	return settings.userExcludedIDs.some(
		(excludedId) =>
			excludedId.length > 0 &&
			(commandId === excludedId || commandId.startsWith(excludedId))
	);
}

/**
 * Checks whether a command should never be recorded in or executed from recent commands
 */
export function shouldExcludeCommand(
	settings: ExclusionSettings,
	commandId: string
): boolean {
	return (
		commandId.startsWith('repeat-last-commands:') ||
		commandId === 'command-palette:open' ||
		settings.excludeCommands.includes(commandId) ||
		isUserExcludedFromTracking(settings, commandId)
	);
}

/**
 * Returns a clean recentCommands array stripped of excluded and self-referential commands
 */
export function sanitizeRecentCommands(
	recentCommands: string[] | undefined,
	settings: ExclusionSettings
): string[] {
	if (!Array.isArray(recentCommands)) {
		return [];
	}
	return recentCommands.filter((id) => !shouldExcludeCommand(settings, id));
}

/**
 * Moves or inserts a command ID at the front of recentCommands, capped at maxHistory
 */
export function recordRecentCommand(
	recentCommands: string[],
	commandId: string,
	maxHistory = 50
): string[] {
	const next = recentCommands.filter((id) => id !== commandId);
	next.unshift(commandId);
	return next.length > maxHistory ? next.slice(0, maxHistory) : next;
}

/**
 * Detects external (out-of-vault) paths shown in Obsidian's Quick Switcher
 */
export function isExternalSwitcherPath(path: string | null | undefined): boolean {
	return Boolean(path?.startsWith('file:'));
}
