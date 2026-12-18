import { sanitizeSvgInlineMarkup } from '@repo/shared/utils/sanitizeSvgInline';

/** Default Iconify ids (simple-icons: monochrome, so they take the theme colour) */
const DEFAULT_SKILL_ICONS: Record<string, string> = {
	typescript: 'simple-icons:typescript',
	javascript: 'simple-icons:javascript',
	python: 'simple-icons:python',
	'c#': 'simple-icons:csharp',
	'c++': 'simple-icons:cplusplus',
	c: 'simple-icons:c',
	java: 'simple-icons:openjdk',
	go: 'simple-icons:go',
	golang: 'simple-icons:go',
	rust: 'simple-icons:rust',
	php: 'simple-icons:php',
	bash: 'simple-icons:gnubash',
	powershell: 'simple-icons:powershell',
	html: 'simple-icons:html5',
	html5: 'simple-icons:html5',
	css: 'simple-icons:css',
	css3: 'simple-icons:css',
	sass: 'simple-icons:sass',
	tailwind: 'simple-icons:tailwindcss',
	svelte: 'simple-icons:svelte',
	sveltekit: 'simple-icons:svelte',
	react: 'simple-icons:react',
	vue: 'simple-icons:vuedotjs',
	angular: 'simple-icons:angular',
	nextjs: 'simple-icons:nextdotjs',
	'node.js': 'simple-icons:nodedotjs',
	nodejs: 'simple-icons:nodedotjs',
	bun: 'simple-icons:bun',
	deno: 'simple-icons:deno',
	express: 'simple-icons:express',
	vite: 'simple-icons:vite',
	postgresql: 'simple-icons:postgresql',
	postgres: 'simple-icons:postgresql',
	mysql: 'simple-icons:mysql',
	mongodb: 'simple-icons:mongodb',
	redis: 'simple-icons:redis',
	sqlite: 'simple-icons:sqlite',
	docker: 'simple-icons:docker',
	kubernetes: 'simple-icons:kubernetes',
	terraform: 'simple-icons:terraform',
	ansible: 'simple-icons:ansible',
	git: 'simple-icons:git',
	github: 'simple-icons:github',
	'github actions': 'simple-icons:githubactions',
	gitlab: 'simple-icons:gitlab',
	jenkins: 'simple-icons:jenkins',
	nginx: 'simple-icons:nginx',
	linux: 'simple-icons:linux',
	ubuntu: 'simple-icons:ubuntu',
	debian: 'simple-icons:debian',
	windows: 'simple-icons:windows11',
	aws: 'simple-icons:amazonaws',
	azure: 'simple-icons:microsoftazure',
	'google cloud': 'simple-icons:googlecloud',
	cloudflare: 'simple-icons:cloudflare',
	grafana: 'simple-icons:grafana',
	prometheus: 'simple-icons:prometheus',
	vscode: 'simple-icons:visualstudiocode',
	figma: 'simple-icons:figma',
	blender: 'simple-icons:blender',
	unity: 'simple-icons:unity',
	'unreal engine': 'simple-icons:unrealengine'
};

export interface SkillIconFields {
	iconType?: string | null;
	iconName?: string | null;
	iconText?: string | null;
	svgUrl?: string | null;
	svgInline?: string | null;
}

export type ResolvedSkillIcon =
	| { kind: 'iconify'; icon: string }
	| { kind: 'url'; url: string }
	| { kind: 'svg'; markup: string }
	| { kind: 'text'; text: string };

function resolveChosenIcon(skill: SkillIconFields): ResolvedSkillIcon | null {
	const { iconType, iconName, iconText, svgUrl, svgInline } = skill;
	if (iconType === 'simple-icons' && iconName) {
		return { kind: 'iconify', icon: `simple-icons:${iconName}` };
	}
	if (iconType === 'svg-url' && svgUrl) return { kind: 'url', url: svgUrl };
	if (iconType === 'svg-inline' && svgInline) {
		const markup = sanitizeSvgInlineMarkup(svgInline);
		return markup ? { kind: 'svg', markup } : null;
	}
	if (iconType === 'custom-text' && iconText) return { kind: 'text', text: iconText };
	return null;
}

export function resolveSkillIcon(
	skill: { name: string } & SkillIconFields
): ResolvedSkillIcon | null {
	const chosen = resolveChosenIcon(skill);
	if (chosen) return chosen;
	const icon = DEFAULT_SKILL_ICONS[skill.name.trim().toLowerCase()];
	return icon ? { kind: 'iconify', icon } : null;
}
