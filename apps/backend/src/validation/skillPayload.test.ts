import { describe, expect, test } from 'bun:test';
import { parseSkillIcon } from './skillPayload';

describe('parseSkillIcon', () => {
	test('no icon type clears the icon', () => {
		const cleared = {
			iconType: null,
			iconName: null,
			iconText: null,
			svgUrl: null,
			svgInline: null
		};
		expect(parseSkillIcon({})).toEqual(cleared);
		expect(parseSkillIcon({ iconType: null, iconName: 'docker' })).toEqual(cleared);
		expect(parseSkillIcon({ iconType: '  ' })).toEqual(cleared);
	});

	test('simple icons keep only their slug', () => {
		expect(
			parseSkillIcon({ iconType: 'simple-icons', iconName: ' docker ', iconText: 'x' })
		).toEqual({
			iconType: 'simple-icons',
			iconName: 'docker',
			iconText: null,
			svgUrl: null,
			svgInline: null
		});
	});

	test('custom svg url and inline markup are accepted', () => {
		const url = parseSkillIcon({ iconType: 'svg-url', svgUrl: 'https://example.com/a.svg' });
		expect(url).toMatchObject({ iconType: 'svg-url', svgUrl: 'https://example.com/a.svg' });
		const inline = parseSkillIcon({
			iconType: 'svg-inline',
			svgInline: '<svg viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>'
		});
		expect(inline).toMatchObject({ iconType: 'svg-inline', svgUrl: null });
	});

	test('rejects bad input', () => {
		expect(parseSkillIcon({ iconType: 'emoji' })).toHaveProperty('error');
		expect(parseSkillIcon({ iconType: 'simple-icons' })).toHaveProperty('error');
		expect(parseSkillIcon({ iconType: 'simple-icons', iconName: 'a:b' })).toHaveProperty('error');
		expect(parseSkillIcon({ iconType: 'lucide', iconName: 'Server' })).toHaveProperty('error');
		expect(parseSkillIcon({ iconType: 'svg-url', svgUrl: 'javascript:alert(1)' })).toHaveProperty(
			'error'
		);
		expect(parseSkillIcon({ iconType: 'svg-inline', svgInline: '<div/>' })).toHaveProperty('error');
		expect(
			parseSkillIcon({ iconType: 'svg-inline', svgInline: '<svg onload="x()"></svg>' })
		).toHaveProperty('error');
	});
});
