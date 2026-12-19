export interface DiscordActivity {
	type: number;
	name: string;
	details: string | null;
	state: string | null;
	image: string | null;
	imageText: string | null;
	startedAt: number | null;
}

export interface DiscordActivityData {
	activity: DiscordActivity | null;
	lastUpdate: string;
}

const ACTIVITY_VERBS: Record<number, string> = {
	0: 'Playing',
	1: 'Streaming',
	3: 'Watching',
	5: 'Competing in'
};

export const activityVerb = (type: number): string => ACTIVITY_VERBS[type] ?? 'Playing';

/** "for 45m" / "for 2h 5m"; null when no start time. */
export function formatElapsed(startedAt: number | null, now: number = Date.now()): string | null {
	if (!startedAt) return null;
	const minutes = Math.max(0, Math.floor((now - startedAt) / 60_000));
	if (minutes < 1) return 'just started';
	if (minutes < 60) return `for ${minutes}m`;
	const hours = Math.floor(minutes / 60);
	return `for ${hours}h ${minutes % 60}m`;
}
