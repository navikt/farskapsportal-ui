import { expect, test, vi } from 'vitest';
import { getNDaysInTheFuture } from '../date';

test('should preserve the local date when adding a day across the Oslo spring DST transition', () => {
    const originalTimeZone = process.env.TZ;
    process.env.TZ = 'Europe/Oslo';

    try {
        expect(new Date(2026, 2, 28, 12).getTimezoneOffset()).toBe(-60);
        expect(new Date(2026, 2, 29, 12).getTimezoneOffset()).toBe(-120);

        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-03-28T22:30:00.000Z'));

        expect(getNDaysInTheFuture(1)).toBe('2026-03-29');
    } finally {
        vi.useRealTimers();

        if (originalTimeZone === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = originalTimeZone;
        }
    }
});
