<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { ResolvedSkillIcon } from '$lib/site/skillIcons';

	let { icon }: { icon: ResolvedSkillIcon } = $props();
</script>

{#if icon.kind === 'iconify'}
	<Icon icon={icon.icon} class="skill-icon" aria-hidden="true" />
{:else if icon.kind === 'url'}
	<span
		class="skill-icon url-icon"
		style="--skill-icon-url: url({JSON.stringify(icon.url)})"
		aria-hidden="true"
	></span>
{:else if icon.kind === 'svg'}
	<span class="skill-icon svg-icon" aria-hidden="true">{@html icon.markup}</span>
{:else}
	<span class="skill-icon text-icon" aria-hidden="true">{icon.text}</span>
{/if}

<style>
	.url-icon {
		display: inline-block;
		background: currentColor;
		mask: var(--skill-icon-url) center / contain no-repeat;
		-webkit-mask: var(--skill-icon-url) center / contain no-repeat;
	}

	.svg-icon {
		display: inline-flex;
	}

	.svg-icon :global(svg) {
		width: 100%;
		height: 100%;
		fill: currentColor; /* pasted SVGs without a fill would otherwise render black */
	}

	/* pasted SVGs often hard-code a colour: follow the theme instead (fill="none" stays) */
	.svg-icon :global(svg [fill]:not([fill='none'])) {
		fill: currentColor;
	}

	.svg-icon :global(svg [stroke]:not([stroke='none'])) {
		stroke: currentColor;
	}

	.text-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		font-size: 0.75rem;
		line-height: 1;
	}
</style>
