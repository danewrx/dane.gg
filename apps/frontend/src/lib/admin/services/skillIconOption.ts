import type { IconOption } from './iconLibraryService';
import type { SkillIconFields } from '$lib/site/skillIcons';

type Fields = Required<SkillIconFields>;

const NO_ICON: Fields = {
	iconType: null,
	iconName: null,
	iconText: null,
	svgUrl: null,
	svgInline: null
};

export function skillIconFields(icon: IconOption | null): Fields {
	if (!icon) return NO_ICON;
	return {
		iconType: icon.type,
		iconName: icon.type === 'simple-icons' ? (icon.iconName ?? null) : null,
		iconText: icon.type === 'custom-text' ? (icon.text ?? null) : null,
		svgUrl: icon.type === 'svg-url' ? (icon.svgUrl ?? null) : null,
		svgInline: icon.type === 'svg-inline' ? (icon.svgInline ?? null) : null
	};
}

export function skillIconOption(fields: SkillIconFields, library: IconOption[]): IconOption | null {
	const { iconType, iconName, iconText, svgUrl, svgInline } = fields;
	const custom = { displayName: 'Custom', category: 'custom' };
	if (iconType === 'svg-url' && svgUrl) {
		return { ...custom, name: svgUrl, type: 'svg-url', svgUrl };
	}
	if (iconType === 'svg-inline' && svgInline) {
		return { ...custom, name: 'svg-inline-custom', type: 'svg-inline', svgInline };
	}
	if (iconType === 'custom-text' && iconText) {
		return { ...custom, name: `custom-text-${iconText}`, type: 'custom-text', text: iconText };
	}
	if (iconType === 'simple-icons' && iconName) {
		return library.find((i) => i.type === 'simple-icons' && i.iconName === iconName) ?? null;
	}
	return null;
}
