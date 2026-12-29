import { fireEvent, render, screen } from 'test-utils';
import { expect, test, vi } from 'vitest';
import DateInput from '../DateInput';

test('should convert a typed date to ISO format', () => {
    const onChange = vi.fn();

    const { rerender } = render(
        <DateInput key="typed" id="termindato" label="Termindato" onChange={onChange} />,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Termindato' }), {
        target: { value: '29.03.2026' },
    });

    expect(onChange).toHaveBeenCalledWith('2026-03-29');

    rerender(
        <DateInput
            key="reopened"
            id="termindato"
            label="Termindato"
            value="2026-03-29"
            onChange={onChange}
        />,
    );

    expect((screen.getByRole('textbox', { name: 'Termindato' }) as HTMLInputElement).value).toBe(
        '29.03.2026',
    );
});

test('should preserve the selected date across the Oslo daylight-saving transition', async () => {
    const originalTimeZone = process.env.TZ;
    process.env.TZ = 'Europe/Oslo';

    try {
        expect(new Date(2026, 2, 28, 12).getTimezoneOffset()).toBe(-60);
        expect(new Date(2026, 2, 29, 12).getTimezoneOffset()).toBe(-120);

        const onChange = vi.fn();
        const { rerender } = render(
            <DateInput
                key="before-selection"
                id="termindato"
                label="Termindato"
                value="2026-03-28"
                onChange={onChange}
            />,
        );

        fireEvent.click(screen.getByTitle('Åpne datovelger'));
        fireEvent.click(await screen.findByRole('button', { name: /29$/ }));

        expect(onChange).toHaveBeenCalledWith('2026-03-29');

        rerender(
            <DateInput
                key="reopened"
                id="termindato"
                label="Termindato"
                value="2026-03-29"
                onChange={onChange}
            />,
        );

        expect(
            (screen.getByRole('textbox', { name: 'Termindato' }) as HTMLInputElement).value,
        ).toBe('29.03.2026');

        fireEvent.click(screen.getByTitle('Åpne datovelger'));
        expect(
            (await screen.findByRole('button', { name: /29$/ })).getAttribute('aria-pressed'),
        ).toBe('true');
    } finally {
        if (originalTimeZone === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = originalTimeZone;
        }
    }
});
