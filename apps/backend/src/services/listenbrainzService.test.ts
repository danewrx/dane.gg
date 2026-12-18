import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { ListenBrainzService, type ListenBrainzListen } from './listenbrainzService';

const listen = (over: Partial<ListenBrainzListen> = {}): ListenBrainzListen => ({
	listened_at: 1771414109,
	track_metadata: {
		artist_name: 'Röyksopp',
		track_name: 'Some Resolve',
		release_name: 'Profound Mysteries II',
		additional_info: { release_mbid: 'f1418001-7f1e-46af-bfdb-95faeded8841' },
		mbid_mapping: {
			caa_id: 32916450708,
			caa_release_mbid: 'f1418001-7f1e-46af-bfdb-95faeded8841',
			recording_mbid: '30d08f4c-d825-4ae1-b79c-44242cddd7c0'
		}
	},
	...over
});

const payload = (listens: ListenBrainzListen[]) => ({ payload: { listens } });
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const realFetch = globalThis.fetch;
let calls: string[];
const mockFetch = (handler: (url: string) => Response) => {
	calls = [];
	globalThis.fetch = mock(async (input: RequestInfo | URL) => {
		const url = String(input);
		calls.push(url);
		return handler(url);
	}) as unknown as typeof fetch;
};

beforeEach(() => {
	process.env.LISTENBRAINZ_USERNAME = 'rob';
});
afterEach(() => {
	globalThis.fetch = realFetch;
	delete process.env.LISTENBRAINZ_USERNAME;
});

describe('ListenBrainzService.getCurrentMusicStatus', () => {
	test('uses playing-now when present', async () => {
		mockFetch(() => json(payload([{ track_metadata: listen().track_metadata }])));
		const s = await ListenBrainzService.getCurrentMusicStatus();
		expect(s).toMatchObject({
			track: 'Some Resolve',
			artist: 'Röyksopp',
			album: 'Profound Mysteries II',
			nowPlaying: true,
			image:
				'https://coverartarchive.org/release/f1418001-7f1e-46af-bfdb-95faeded8841/32916450708-500.jpg',
			url: 'https://musicbrainz.org/recording/30d08f4c-d825-4ae1-b79c-44242cddd7c0'
		});
		expect(calls).toEqual(['https://api.listenbrainz.org/1/user/rob/playing-now']);
	});

	test('falls back to the last listen with its real listened_at', async () => {
		mockFetch((url) => json(payload(url.endsWith('playing-now') ? [] : [listen()])));
		const s = await ListenBrainzService.getCurrentMusicStatus();
		expect(s.nowPlaying).toBe(false);
		expect(s.track).toBe('Some Resolve');
		expect(s.lastUpdate).toBe(new Date(1771414109 * 1000).toISOString());
		expect(calls[1]).toBe('https://api.listenbrainz.org/1/user/rob/listens?count=1');
	});

	test('returns the empty status when there are no listens', async () => {
		mockFetch(() => json(payload([])));
		const s = await ListenBrainzService.getCurrentMusicStatus();
		expect(s).toMatchObject({ track: null, artist: null, album: null, image: null, url: null });
		expect(s.nowPlaying).toBe(false);
	});

	test('returns the empty status on API error', async () => {
		mockFetch(() => new Response('nope', { status: 500 }));
		const s = await ListenBrainzService.getCurrentMusicStatus();
		expect(s.track).toBeNull();
		expect(s.nowPlaying).toBe(false);
	});

	test('searches MusicBrainz for the release when the listen is unmatched', async () => {
		const bare = listen({
			track_metadata: { artist_name: 'ericdoa', track_name: 'T', release_name: 'R' }
		});
		mockFetch((url) =>
			url.includes('musicbrainz.org/ws/2/release')
				? json({ releases: [{ id: 'dd40350a', score: 100 }] })
				: json(payload(url.endsWith('playing-now') ? [bare] : []))
		);
		const s = await ListenBrainzService.getCurrentMusicStatus();
		expect(s.image).toBe('https://coverartarchive.org/release/dd40350a/front-500');
	});

	test('ignores low-score MusicBrainz matches and uses iTunes', async () => {
		const bare = listen({ track_metadata: { artist_name: 'A', track_name: 'T' } });
		mockFetch((url) =>
			url.includes('musicbrainz.org')
				? json({ releases: [{ id: 'x', score: 40 }] })
				: url.includes('itunes.apple.com')
					? json({ results: [{ artworkUrl100: 'https://x.test/100x100bb.jpg' }] })
					: json(payload(url.endsWith('playing-now') ? [bare] : []))
		);
		expect((await ListenBrainzService.getCurrentMusicStatus()).image).toBe(
			'https://x.test/600x600bb.jpg'
		);
	});

	test('uses the iTunes fallback when there is no release MBID', async () => {
		const bare = listen({ track_metadata: { artist_name: 'A', track_name: 'T' } });
		mockFetch((url) =>
			url.includes('itunes.apple.com')
				? json({ results: [{ artworkUrl100: 'https://x.test/100x100bb.jpg' }] })
				: json(payload(url.endsWith('playing-now') ? [bare] : []))
		);
		const s = await ListenBrainzService.getCurrentMusicStatus();
		expect(s.image).toBe('https://x.test/600x600bb.jpg');
		expect(s.url).toBeNull();
		expect(s.album).toBeNull();
	});
});

describe('ListenBrainzService.isConfigured', () => {
	test('reflects LISTENBRAINZ_USERNAME', () => {
		expect(ListenBrainzService.isConfigured()).toBe(true);
		delete process.env.LISTENBRAINZ_USERNAME;
		expect(ListenBrainzService.isConfigured()).toBe(false);
	});
});

describe('ListenBrainzService.buildCoverArtUrl', () => {
	test('prefers caa_id when mapped', () => {
		expect(ListenBrainzService.buildCoverArtUrl(listen().track_metadata)).toBe(
			'https://coverartarchive.org/release/f1418001-7f1e-46af-bfdb-95faeded8841/32916450708-500.jpg'
		);
	});
	test('uses front-500 for an unmapped release MBID', () => {
		expect(
			ListenBrainzService.buildCoverArtUrl({
				artist_name: 'A',
				track_name: 'T',
				additional_info: { release_mbid: 'abc' }
			})
		).toBe('https://coverartarchive.org/release/abc/front-500');
	});
	test('returns null without any MBID', () => {
		expect(ListenBrainzService.buildCoverArtUrl({ artist_name: 'A', track_name: 'T' })).toBeNull();
	});
});
