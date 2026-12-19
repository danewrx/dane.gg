export interface DiscordActivity {
	/** Discord activity type: 0 Playing, 1 Streaming, 3 Watching, 5 Competing */
	type: number;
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

interface LanyardUser {
	discord_status?: string;
	activities?: LanyardActivity[];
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

const DISCORD_API = 'https://discord.com/api/v10';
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

	private static appIcons = new Map<string, string | null>();

	/** Games Discord detects itself (no rich presence) have no assets: use the app's own icon. */
	private static async appIcon(applicationId?: string): Promise<string | null> {
		if (!applicationId || !/^\d+$/.test(applicationId)) return null;
		if (this.appIcons.has(applicationId)) return this.appIcons.get(applicationId) ?? null;
		let url: string | null = null;
		try {
			const res = await fetch(`${DISCORD_API}/applications/${applicationId}/rpc`);
			const icon = res.ok ? ((await res.json()) as { icon?: string | null }).icon : null;
			if (icon) url = `https://cdn.discordapp.com/app-icons/${applicationId}/${icon}.png`;
		} catch {
			return null;
		}
		this.appIcons.set(applicationId, url);
		return url;
	}

	private static async toActivity(a: LanyardActivity): Promise<DiscordActivity> {
		return {
			type: a.type,
			name: a.name,
			details: a.details ?? null,
			state: a.state ?? null,
			image:
				this.resolveImage(a.assets?.large_image, a.application_id) ??
				(await this.appIcon(a.application_id)),
			imageText: a.assets?.large_text ?? null,
			startedAt: a.timestamps?.start ?? null
		};
	}

	private static async fetchUser(): Promise<LanyardUser> {
		const id = encodeURIComponent(process.env.LANYARD_USER_ID ?? '');
		const response = await fetch(`${LANYARD_URL}/${id}`, {
			headers: { Accept: 'application/json' }
		});
		if (!response.ok) {
			throw new Error(`Lanyard API error: ${response.status} - ${await response.text()}`);
		}
		return ((await response.json()) as { data?: LanyardUser }).data ?? {};
	}

	static async getCurrentActivity(): Promise<DiscordActivityStatus> {
		const user = await this.fetchUser();
		const found = user.activities?.find((a) => SHOWN_TYPES.has(a.type));
		return {
			activity: found ? await this.toActivity(found) : null,
			lastUpdate: new Date().toISOString()
		};
	}

	/** Same 0/1 shape as the stored status: idle and do-not-disturb count as online. */
	static async getOnlineStatus(): Promise<{ status: 0 | 1; lastUpdate: string }> {
		const user = await this.fetchUser();
		const online = !!user.discord_status && user.discord_status !== 'offline';
		return { status: online ? 1 : 0, lastUpdate: new Date().toISOString() };
	}
}
