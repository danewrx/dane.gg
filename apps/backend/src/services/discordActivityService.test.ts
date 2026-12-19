import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { DiscordActivityService } from './discordActivityService';

// Shape of https://api.lanyard.rest/v1/users/:id (trimmed to relevant fields).
const lanyard = (activities: unknown[]) => ({
	success: true,
	data: { discord_status: 'online', listening_to_spotify: false, spotify: null, activities }
});

const game = {
	type: 0,
	name: 'Counter-Strike 2',
	application_id: '730',
	details: 'Competitive',
	state: 'Dust II',
	timestamps: { start: 1771414109000 },
	assets: { large_image: '1234567890', large_text: 'Dust II' }
};
const custom = { type: 4, name: 'Custom Status', state: 'busy' };
const spotify = { type: 2, name: 'Spotify', details: 'Some Resolve', state: 'Röyksopp' };

const realFetch = globalThis.fetch;
let calls: string[];
const mockFetch = (body: unknown, status = 200) => {
	calls = [];
	globalThis.fetch = mock(async (input: RequestInfo | URL) => {
		calls.push(String(input));
		return new Response(JSON.stringify(body), { status });
	}) as unknown as typeof fetch;
};

beforeEach(() => {
	process.env.LANYARD_USER_ID = '123456789012345678';
});
afterEach(() => {
	globalThis.fetch = realFetch;
	delete process.env.LANYARD_USER_ID;
});

describe('DiscordActivityService', () => {
	test('isConfigured follows the env var', () => {
		expect(DiscordActivityService.isConfigured()).toBe(true);
		delete process.env.LANYARD_USER_ID;
		expect(DiscordActivityService.isConfigured()).toBe(false);
	});

	test('maps a game activity and skips custom status and Spotify', async () => {
		mockFetch(lanyard([custom, spotify, game]));
		const { activity } = await DiscordActivityService.getCurrentActivity();
		expect(calls[0]).toBe('https://api.lanyard.rest/v1/users/123456789012345678');
		expect(activity).toEqual({
			type: 0,
			name: 'Counter-Strike 2',
			details: 'Competitive',
			state: 'Dust II',
			image: 'https://cdn.discordapp.com/app-assets/730/1234567890.png',
			imageText: 'Dust II',
			startedAt: 1771414109000
		});
	});

	test('falls back to the application icon when the game has no rich-presence image', async () => {
		const detected = { type: 0, name: 'Black Mesa', application_id: '451540911172747284' };
		calls = [];
		globalThis.fetch = mock(async (input: RequestInfo | URL) => {
			calls.push(String(input));
			const body = String(input).includes('lanyard')
				? lanyard([detected])
				: { id: '451540911172747284', icon: 'abc123' };
			return new Response(JSON.stringify(body));
		}) as unknown as typeof fetch;
		const { activity } = await DiscordActivityService.getCurrentActivity();
		expect(activity?.image).toBe(
			'https://cdn.discordapp.com/app-icons/451540911172747284/abc123.png'
		);
		expect(calls[1]).toBe('https://discord.com/api/v10/applications/451540911172747284/rpc');
	});

	test('returns null activity when only music / custom status is present', async () => {
		mockFetch(lanyard([custom, spotify]));
		expect((await DiscordActivityService.getCurrentActivity()).activity).toBeNull();
	});

	test('throws on API error', async () => {
		mockFetch({ success: false }, 404);
		await expect(DiscordActivityService.getCurrentActivity()).rejects.toThrow('Lanyard API error');
	});

	test.each<[string, 0 | 1]>([
		['online', 1],
		['idle', 1],
		['dnd', 1],
		['offline', 0]
	])('getOnlineStatus maps %s to %d', async (discord_status, expected) => {
		mockFetch({ success: true, data: { discord_status, activities: [] } });
		expect((await DiscordActivityService.getOnlineStatus()).status).toBe(expected);
	});

	test('resolveImage handles external, app-asset and unknown keys', () => {
		expect(DiscordActivityService.resolveImage('mp:external/abc/https/x.io/a.png')).toBe(
			'https://media.discordapp.net/external/abc/https/x.io/a.png'
		);
		expect(DiscordActivityService.resolveImage('99', '7')).toBe(
			'https://cdn.discordapp.com/app-assets/7/99.png'
		);
		expect(DiscordActivityService.resolveImage('99')).toBeNull();
		expect(DiscordActivityService.resolveImage('spotify:ab67')).toBeNull();
		expect(DiscordActivityService.resolveImage(undefined)).toBeNull();
	});
});
