import { describe, expect, it } from 'vitest';
import { formatElapsed } from './discordActivity';

const now = 1771414109000;

describe('formatElapsed', () => {
	it('returns null without a start time', () => {
		expect(formatElapsed(null, now)).toBeNull();
	});
	it('handles under a minute, minutes and hours', () => {
		expect(formatElapsed(now - 20_000, now)).toBe('just started');
		expect(formatElapsed(now - 45 * 60_000, now)).toBe('for 45m');
		expect(formatElapsed(now - 125 * 60_000, now)).toBe('for 2h 5m');
	});
	it('clamps a start time in the future', () => {
		expect(formatElapsed(now + 60_000, now)).toBe('just started');
	});
});
