import { describe, expect, it } from 'vitest';
import type { IconOption } from './iconLibraryService';
import { skillIconFields, skillIconOption } from './skillIconOption';

const docker: IconOption = {
	name: 'simple-icons-docker',
	displayName: 'Docker',
	type: 'simple-icons',
	iconSet: 'simple-icons',
	iconName: 'docker',
	category: 'simple-icons'
};

describe('skillIconFields', () => {
	it('clears everything for no selection', () => {
		expect(skillIconFields(null)).toEqual({
			iconType: null,
			iconName: null,
			iconText: null,
			svgUrl: null,
			svgInline: null
		});
	});

	it('keeps only the field that belongs to the icon type', () => {
		expect(skillIconFields(docker)).toMatchObject({ iconType: 'simple-icons', iconName: 'docker' });
		expect(
			skillIconFields({
				name: 'x',
				displayName: 'x',
				type: 'svg-url',
				svgUrl: 'https://e.com/a.svg',
				category: 'c'
			})
		).toMatchObject({ iconType: 'svg-url', svgUrl: 'https://e.com/a.svg', iconName: null });
	});
});

describe('skillIconOption', () => {
	it('round-trips simple and custom icons', () => {
		expect(skillIconOption({ iconType: 'simple-icons', iconName: 'docker' }, [docker])).toBe(
			docker
		);
		const url = skillIconOption({ iconType: 'svg-url', svgUrl: 'https://e.com/a.svg' }, []);
		expect(url).toMatchObject({ type: 'svg-url', svgUrl: 'https://e.com/a.svg' });
	});

	it('returns null when nothing is stored or the library icon is unknown', () => {
		expect(skillIconOption({}, [docker])).toBeNull();
		expect(skillIconOption({ iconType: 'simple-icons', iconName: 'nope' }, [docker])).toBeNull();
	});
});
