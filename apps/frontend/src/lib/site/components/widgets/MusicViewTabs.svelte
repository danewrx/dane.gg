<script lang="ts">
	import { tick } from 'svelte';
	import { Activity, Music } from 'lucide-svelte';

	let { view = $bindable('activity') }: { view?: 'activity' | 'music' } = $props();

	const tabs = [
		{ id: 'activity', label: 'Activity', icon: Activity },
		{ id: 'music', label: 'Listening', icon: Music }
	] as const;

	function onKeydown(e: KeyboardEvent) {
		if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
		view = view === 'activity' ? 'music' : 'activity';
		void tick().then(() => document.getElementById(`music-tab-${view}`)?.focus());
	}
</script>

<div class="pill music-view-pill" role="tablist" aria-label="Widget view">
	{#each tabs as tab (tab.id)}
		<button
			type="button"
			role="tab"
			id="music-tab-{tab.id}"
			aria-selected={view === tab.id}
			aria-controls="music-panel"
			tabindex={view === tab.id ? 0 : -1}
			class="music-view-btn"
			class:active={view === tab.id}
			onclick={() => (view = tab.id)}
			aria-label={tab.label}
			title={tab.label}
			onkeydown={onKeydown}
			><tab.icon size={12} aria-hidden="true" /><span class="music-view-label" aria-hidden="true"
				>{tab.label}</span
			></button
		>
	{/each}
</div>

<style>
	/* Text labels are for themes that style the switch as a menu bar. */
	.music-view-label {
		display: none;
	}
	/* Colours derive from currentColor so the switch reads on any theme. */
	.pill {
		display: inline-flex;
		gap: 4px;
		padding: 2px 6px;
		border: 1px solid color-mix(in srgb, currentColor 35%, transparent);
		border-radius: 999px;
		color: var(--text-primary, inherit);
	}
	button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 16px;
		background: none;
		border: 0;
		padding: 0;
		color: inherit;
		opacity: 0.4;
		cursor: pointer;
	}
	button.active {
		color: var(--accent-color, currentColor);
		opacity: 1;
	}
	button:focus-visible {
		outline: 1px solid currentColor !important;
	}
</style>
