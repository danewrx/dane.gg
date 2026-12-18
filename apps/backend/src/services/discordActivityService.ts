export interface DiscordActivity {
	name: string;
	details: string | null;
	state: string | null;
	image: string | null;
	imageText: string | null;
	startedAt: number | null;
}

export interface DiscordActivityStatus {
	activity: DiscordActivity | null;
	lastUpdate: string;
}

interface LanyardActivity {
	type: number;
	name: string;
	details?: string;
	state?: string;
	application_id?: string;
	timestamps?: { start?: number };
	assets?: { large_image?: string; large_text?: string };
}

const LANYARD_URL = 'https://api.lanyard.rest/v1/users';
// 0 Playing, 1 Streaming, 3 Watching, 5 Competing. Skipped: 2 Listening (ListenBrainz tab covers music), 4 Custom status.
const SHOWN_TYPES = new Set([0, 1, 3, 5]);

export class DiscordActivityService {
	static isConfigured(): boolean {
		return !!process.env.LANYARD_USER_ID;
	}

	/** Rich-presence asset key -> CDN URL; null for formats we can't resolve (e.g. spotify:). */
	static resolveImage(key: string | undefined, applicationId?: string): string | null {
		if (!key) return null;
		if (key.startsWith('mp:')) return `https://media.discordapp.net/${key.slice(3)}`;
		if (/^\d+$/.test(key) && applicationId) {
			return `https://cdn.discordapp.com/app-assets/${applicationId}/${key}.png`;
		}
		return null;
	}

	private static toActivity(a: LanyardActivity): DiscordActivity {
		return {
			name: a.name,
			details: a.details ?? null,
			state: a.state ?? null,
			image: this.resolveImage(a.assets?.large_image, a.application_id),
			imageText: a.assets?.large_text ?? null,
			startedAt: a.timestamps?.start ?? null
		};
	}

	static async getCurrentActivity(): Promise<DiscordActivityStatus> {
		const id = encodeURIComponent(process.env.LANYARD_USER_ID ?? '');
		const response = await fetch(`${LANYARD_URL}/${id}`, { headers: { Accept: 'application/json' } });
		if (!response.ok) {
			throw new Error(`Lanyard API error: ${response.status} - ${await response.text()}`);
		}
		const body = (await response.json()) as { data?: { activities?: LanyardActivity[] } };
		const found = body.data?.activities?.find((a) => SHOWN_TYPES.has(a.type));
		return {
			activity: found ? this.toActivity(found) : null,
			lastUpdate: new Date().toISOString()
		};
	}
}
