import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
	formatAliasName,
	fuzzyMatch,
	isExternalSwitcherPath,
	isUserExcludedFromTracking,
	parseAliasName,
	recordRecentCommand,
	sanitizeRecentCommands,
	shouldExcludeCommand,
	splitCommandDisplay,
	stripAliasPrefix
} from '../src/logic.ts';

describe('Alias helpers', () => {
	it('parses "[alias] Original name" cleanly', () => {
		assert.deepEqual(parseAliasName('[pin] Toggle pin'), {
			alias: 'pin',
			originalName: 'Toggle pin'
		});
	});

	it('returns empty alias when no prefix is present', () => {
		assert.deepEqual(parseAliasName('Toggle pin'), {
			alias: '',
			originalName: 'Toggle pin'
		});
	});

	it('strips existing alias prefix without touching the rest of the name', () => {
		assert.equal(stripAliasPrefix('[tp] Editor: Toggle [brackets]'), 'Editor: Toggle [brackets]');
		assert.equal(stripAliasPrefix('Editor: Toggle pin'), 'Editor: Toggle pin');
	});

	it('formats, updates, and clears aliases', () => {
		assert.equal(formatAliasName('  tp  ', 'Editor: Toggle pin'), '[tp] Editor: Toggle pin');
		assert.equal(formatAliasName('new', '[old] Editor: Toggle pin'), '[new] Editor: Toggle pin');
		assert.equal(formatAliasName('   ', '[old] Editor: Toggle pin'), 'Editor: Toggle pin');
	});
});

describe('fuzzyMatch', () => {
	it('matches empty query and case-insensitive ordered subsequences', () => {
		assert.equal(fuzzyMatch('', 'Anything'), true);
		assert.equal(fuzzyMatch('tgp', 'Toggle pin'), true);
		assert.equal(fuzzyMatch('TGP', 'toggle pin'), true);
		assert.equal(fuzzyMatch('ptg', 'Toggle pin'), false);
	});
});

describe('splitCommandDisplay', () => {
	it('splits only on the first colon so additional colons are preserved', () => {
		assert.deepEqual(splitCommandDisplay('My Plugin: Format: Title'), {
			prefix: 'My Plugin',
			label: ' Format: Title'
		});
		assert.deepEqual(splitCommandDisplay('[a] Plugin: Action: Extra'), {
			prefix: '[a] Plugin',
			label: ' Action: Extra'
		});
	});

	it('returns null when there is no colon', () => {
		assert.equal(splitCommandDisplay('Toggle pin'), null);
	});
});

describe('Exclusion & anti-recursion logic', () => {
	const baseSettings = {
		excludeCommands: ['hidden:cmd'],
		userExcludedIDs: ['workspace:copy-path', 'templater:', '']
	};

	it('matches exact and prefix user exclusions while ignoring empty entries', () => {
		assert.equal(isUserExcludedFromTracking(baseSettings, 'workspace:copy-path'), true);
		assert.equal(isUserExcludedFromTracking(baseSettings, 'templater:insert'), true);
		assert.equal(isUserExcludedFromTracking(baseSettings, 'editor:toggle-bold'), false);
	});

	it('always excludes self commands, command-palette:open, hidden and user-excluded commands', () => {
		assert.equal(
			shouldExcludeCommand(baseSettings, 'repeat-last-commands:repeat-last-command'),
			true
		);
		assert.equal(
			shouldExcludeCommand(baseSettings, 'repeat-last-commands:repeat-commands'),
			true
		);
		assert.equal(shouldExcludeCommand(baseSettings, 'command-palette:open'), true);
		assert.equal(shouldExcludeCommand(baseSettings, 'hidden:cmd'), true);
		assert.equal(shouldExcludeCommand(baseSettings, 'workspace:copy-path'), true);
		assert.equal(shouldExcludeCommand(baseSettings, 'editor:toggle-bold'), false);
	});

	it('sanitizes recentCommands safely and preserves valid command order', () => {
		assert.deepEqual(sanitizeRecentCommands(undefined, baseSettings), []);
		assert.deepEqual(
			sanitizeRecentCommands(
				[
					'repeat-last-commands:repeat-last-command',
					'editor:toggle-bold',
					'hidden:cmd',
					'workspace:copy-path',
					'editor:toggle-italics'
				],
				baseSettings
			),
			['editor:toggle-bold', 'editor:toggle-italics']
		);
	});
});

describe('recordRecentCommand', () => {
	it('moves an existing command to the front without duplicating it', () => {
		assert.deepEqual(
			recordRecentCommand(['cmd-a', 'cmd-b', 'cmd-c'], 'cmd-b'),
			['cmd-b', 'cmd-a', 'cmd-c']
		);
	});

	it('caps recent history to maxHistory', () => {
		const initial = ['1', '2', '3'];
		assert.deepEqual(recordRecentCommand(initial, '4', 3), ['4', '1', '2']);
	});
});

describe('isExternalSwitcherPath', () => {
	it('detects file: external paths and ignores vault paths or empty values', () => {
		assert.equal(isExternalSwitcherPath('file:C:/Users/demo/Desktop/Note'), true);
		assert.equal(isExternalSwitcherPath('file:/Users/demo/Note'), true);
		assert.equal(isExternalSwitcherPath('Notes/Plan du jour'), false);
		assert.equal(isExternalSwitcherPath(''), false);
		assert.equal(isExternalSwitcherPath(null), false);
		assert.equal(isExternalSwitcherPath(undefined), false);
	});
});
