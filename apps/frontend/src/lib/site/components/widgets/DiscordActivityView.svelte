<script lang="ts">
	import { onMount } from 'svelte';
	import { Gamepad2 } from 'lucide-svelte';
	import { activityVerb, formatElapsed, type DiscordActivity } from '$lib/site/discordActivity';

	let { activity }: { activity: DiscordActivity } = $props();
	let now = $state(Date.now());

	onMount(() => {
		const timer = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(timer);
	});

	const elapsed = $derived(formatElapsed(activity.startedAt, now));
</script>

<div class="activity-view">
	<div class="art">
		{#if activity.image}
			<img
				src={activity.image}
				alt={activity.imageText ?? activity.name}
				width={64}
				height={64}
				loading="lazy"
				decoding="async"
			/>
		{:else}
			<div class="no-image" aria-hidden="true"><Gamepad2 size={20} /></div>
		{/if}
	</div>
	<div class="details">
		<div class="verb">{activityVerb(activity.type)}</div>
		<div class="title-row">
			<span class="name">{activity.name}</span>
			{#if elapsed}<span class="elapsed">{elapsed}</span>{/if}
		</div>
		{#if activity.details}<div class="line">{activity.details}</div>{/if}
		{#if activity.state}<div class="line">{activity.state}</div>{/if}
	</div>
</div>

<style>
	.activity-view {
		min-height: 71px;
		display: flex;
		gap: 12px;
		align-items: center;
	}
	.art img,
	.no-image {
		width: 64px;
		height: 64px;
		object-fit: cover;
		border: 1px solid var(--theme-border, rgba(255, 255, 255, 0.15));
	}
	.no-image {
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--theme-text-muted, var(--text-muted, #999999));
		background: var(--theme-background, var(--background-secondary, #2a2a2a));
	}
	.details {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 64px;
		gap: 2px;
	}
	.title-row {
		display: flex;
		align-items: baseline;
		gap: 8px;
		min-width: 0;
	}
	.title-row .name {
		min-width: 0;
	}
	.title-row .elapsed {
		flex-shrink: 0;
	}
	.verb {
		font-size: calc(11 * 1em / 14);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--theme-text-muted, var(--text-muted, #999999));
	}
	.name,
	.line,
	.elapsed {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		line-height: 1.3;
	}
	.name {
		font-weight: 600;
		font-size: calc(15 * 1em / 14);
	}
	.line {
		font-size: calc(13 * 1em / 14);
	}
	.elapsed {
		font-size: calc(12 * 1em / 14);
		color: var(--text-muted, #71767a);
	}
	@media (max-width: 768px) {
		.activity-view {
			min-height: 67px;
		}
		.art img,
		.no-image {
			width: 52px;
			height: 52px;
		}
		.details {
			min-height: 52px;
		}
	}
	@media (max-width: 480px) {
		.art img,
		.no-image {
			width: 60px;
			height: 60px;
		}
		.details {
			min-height: 60px;
		}
	}
</style>
