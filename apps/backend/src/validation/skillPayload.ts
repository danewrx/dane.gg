import { validateUpdateSocialLinkIconFields } from './socialLinkPayload';

export type SkillIconFields = {
	iconType: string | null;
	iconName: string | null;
	iconText: string | null;
	svgUrl: string | null;
	svgInline: string | null;
};

const NO_ICON: SkillIconFields = {
	iconType: null,
	iconName: null,
	iconText: null,
	svgUrl: null,
	svgInline: null
};

function trimmedOrNull(value: unknown): string | null {
	return typeof value === 'string' && value.trim() ? value.trim() : null;
}

// Simple Icons slugs are lowercase alphanumerics
const SIMPLE_ICON_SLUG = /^[a-z0-9]{1,100}$/;
const CUSTOM_TYPES = ['svg-url', 'svg-inline', 'custom-text'];

/** Validates the icon fields of a skill body: a Simple Icons slug or a custom icon */
export function parseSkillIcon(body: {
	iconType?: unknown;
	iconName?: unknown;
	iconText?: unknown;
	svgUrl?: unknown;
	svgInline?: unknown;
}): { error: string } | SkillIconFields {
	const iconType = trimmedOrNull(body.iconType);
	if (!iconType) return NO_ICON;

	if (iconType === 'simple-icons') {
		const iconName = trimmedOrNull(body.iconName);
		return iconName && SIMPLE_ICON_SLUG.test(iconName)
			? { ...NO_ICON, iconType, iconName }
			: { error: 'A valid Simple Icons name is required' };
	}
	if (!CUSTOM_TYPES.includes(iconType)) {
		return { error: 'Icon type must be simple-icons, svg-url, svg-inline or custom-text' };
	}

	const svg = validateUpdateSocialLinkIconFields(body);
	if ('error' in svg) return svg;
	return {
		...NO_ICON,
		iconType,
		iconText: iconType === 'custom-text' ? trimmedOrNull(body.iconText) : null,
		svgUrl: svg.svgUrlResolved ?? null,
		svgInline: svg.svgInlineStored ?? null
	};
}
