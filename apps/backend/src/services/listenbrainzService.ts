import { logger } from '../utils/logger';

export interface ListenBrainzListen {
	listened_at?: number;
	track_metadata: {
		artist_name: string;
		track_name: string;
		release_name?: string;
		additional_info?: { release_mbid?: string; recording_mbid?: string; origin_url?: string };
		mbid_mapping?: {
			caa_id?: number;
			caa_release_mbid?: string;
			release_mbid?: string;
			recording_mbid?: string;
		};
	};
}

export interface MusicStatus {
	track: string | null;
	artist: string | null;
	album: string | null;
	image: string | null;
	url: string | null;
	nowPlaying: boolean;
	lastUpdate: string;
}

const API_BASE_URL = 'https://api.listenbrainz.org/1';

const emptyStatus = (): MusicStatus => ({
	track: null,
	artist: null,
	album: null,
	image: null,
	url: null,
	nowPlaying: false,
	lastUpdate: new Date().toISOString()
});

export class ListenBrainzService {
	static isConfigured(): boolean {
		return !!process.env.LISTENBRAINZ_USERNAME;
	}

	private static async fetchListens(path: string): Promise<ListenBrainzListen[]> {
		const username = encodeURIComponent(process.env.LISTENBRAINZ_USERNAME ?? '');
		const response = await fetch(`${API_BASE_URL}/user/${username}/${path}`, {
			headers: { Accept: 'application/json' }
		});
		if (!response.ok) {
			throw new Error(`ListenBrainz API error: ${response.status} - ${await response.text()}`);
		}
		const data = (await response.json()) as { payload?: { listens?: ListenBrainzListen[] } };
		return data.payload?.listens ?? [];
	}

	/** Cover Art Archive URL for a listen, or null when MusicBrainz has no release for it. */
	static buildCoverArtUrl(meta: ListenBrainzListen['track_metadata']): string | null {
		const m = meta.mbid_mapping;
		if (m?.caa_id && m.caa_release_mbid) {
			return `https://coverartarchive.org/release/${m.caa_release_mbid}/${m.caa_id}-500.jpg`;
		}
		const release = m?.release_mbid ?? meta.additional_info?.release_mbid;
		return release ? `https://coverartarchive.org/release/${release}/front-500` : null;
	}

	private static buildTrackUrl(meta: ListenBrainzListen['track_metadata']): string | null {
		const origin = meta.additional_info?.origin_url;
		if (origin?.startsWith('https://')) return origin;
		const recording = meta.mbid_mapping?.recording_mbid ?? meta.additional_info?.recording_mbid;
		return recording ? `https://musicbrainz.org/recording/${recording}` : null;
	}

	private static async toStatus(
		listen: ListenBrainzListen,
		nowPlaying: boolean
	): Promise<MusicStatus> {
		const meta = listen.track_metadata;
		const lastUpdate =
			!nowPlaying && listen.listened_at
				? new Date(listen.listened_at * 1000).toISOString()
				: new Date().toISOString();
		return {
			track: meta.track_name,
			artist: meta.artist_name,
			album: meta.release_name || null,
			image:
				this.buildCoverArtUrl(meta) ??
				(await this.searchMusicBrainzCoverArt(
					meta.artist_name,
					meta.release_name || meta.track_name
				)) ??
				(await this.fetchFallbackCoverArt(meta.artist_name, meta.track_name)),
			url: this.buildTrackUrl(meta),
			nowPlaying,
			lastUpdate
		};
	}

	/** Current track, else the last listen, else an empty status. Never throws. */
	static async getCurrentMusicStatus(): Promise<MusicStatus> {
		try {
			const [playing] = await this.fetchListens('playing-now');
			if (playing) return await this.toStatus(playing, true);

			const [last] = await this.fetchListens('listens?count=1');
			if (last) return await this.toStatus(last, false);

			logger.info('No music data available from ListenBrainz');
		} catch (error) {
			logger.error('Error getting music status from ListenBrainz:', error);
		}
		return emptyStatus();
	}

	/** Unmatched listens find the release by name on MusicBrainz. */
	private static async searchMusicBrainzCoverArt(
		artist: string,
		release: string
	): Promise<string | null> {
		const esc = (v: string) => v.replaceAll(/["\\]/g, '\\$&');
		try {
			const url = new URL('https://musicbrainz.org/ws/2/release/');
			url.searchParams.set('query', `release:"${esc(release)}" AND artist:"${esc(artist)}"`);
			url.searchParams.set('fmt', 'json');
			url.searchParams.set('limit', '1');

			const response = await fetch(url.toString(), {
				headers: {
					Accept: 'application/json',
					'User-Agent': 'dane.gg-nowplaying/1.0 (https://dane.gg)'
				}
			});
			if (!response.ok) return null;

			const data = (await response.json()) as { releases?: Array<{ id: string; score?: number }> };
			const top = data.releases?.[0];
			if (!top || (top.score ?? 0) < 90) return null;
			return `https://coverartarchive.org/release/${top.id}/front-500`;
		} catch (error) {
			logger.warn('Cover art fallback (MusicBrainz) failed:', error);
			return null;
		}
	}

	/** Apple iTunes Search fallback for tracks without a MusicBrainz release */
	private static async fetchFallbackCoverArt(
		artist: string,
		track: string
	): Promise<string | null> {
		const term = `${track} ${artist}`.trim().slice(0, 200);
		if (!term) return null;

		try {
			const url = new URL('https://itunes.apple.com/search');
			url.searchParams.set('term', term);
			url.searchParams.set('entity', 'song');
			url.searchParams.set('limit', '1');

			const response = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
			if (!response.ok) return null;

			const data = (await response.json()) as { results?: Array<{ artworkUrl100?: string }> };
			const artwork = data.results?.[0]?.artworkUrl100;
			if (typeof artwork !== 'string' || !artwork.startsWith('https://')) return null;
			return artwork.replaceAll(/100x100bb/gi, '600x600bb');
		} catch (error) {
			logger.warn('Cover art fallback (iTunes) failed:', error);
			return null;
		}
	}
}
