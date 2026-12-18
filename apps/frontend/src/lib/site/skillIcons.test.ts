import { describe, expect, it } from 'vitest';
import { resolveSkillIcon } from './skillIcons';

describe('resolveSkillIcon', () => {
	it('prefers the chosen library icon', () => {
		expect(
			resolveSkillIcon({ name: 'Docker', iconType: 'simple-icons', iconName: 'podman' })
		).toEqual({
			kind: 'iconify',
			icon: 'simple-icons:podman'
		});
	});

	it('resolves custom url, inline svg and text icons', () => {
		expect(
			resolveSkillIcon({ name: 'x', iconType: 'svg-url', svgUrl: 'https://e.com/a.svg' })
		).toEqual({ kind: 'url', url: 'https://e.com/a.svg' });
		expect(
			resolveSkillIcon({
				name: 'x',
				iconType: 'svg-inline',
				svgInline: '<svg viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>'
			})?.kind
		).toBe('svg');
		expect(resolveSkillIcon({ name: 'x', iconType: 'custom-text', iconText: 'JS' })).toEqual({
			kind: 'text',
			text: 'JS'
		});
	});

	it('falls back to the name lookup, ignoring case and whitespace', () => {
		expect(resolveSkillIcon({ name: ' TypeScript ' })).toEqual({
			kind: 'iconify',
			icon: 'simple-icons:typescript'
		});
		expect(resolveSkillIcon({ name: 'Docker', iconType: 'simple-icons', iconName: '' })).toEqual({
			kind: 'iconify',
			icon: 'simple-icons:docker'
		});
	});

	it('returns null for unknown tools so the UI shows text only', () => {
		expect(resolveSkillIcon({ name: 'Some Obscure Tool' })).toBeNull();
	});
});
