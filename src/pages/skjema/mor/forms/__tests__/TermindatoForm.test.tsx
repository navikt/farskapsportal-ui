import { fireEvent, render, runAxe, screen, waitFor } from 'test-utils';
import { expect, test, vi } from 'vitest';
import texts from 'texts/nb';
import { DAYS_IN_EIGHTEEN_WEEKS_PLUS_3, DAYS_IN_THREE_WEEKS } from 'utils/constants';
import { getNDaysInTheFuture, getNDaysInThePast } from 'utils/date';
import TermindatoForm, { TermindatoFormProps } from '../TermindatoForm';

const termindatoLabel = texts['termindato'];
const requiredErrorMessage = texts['skjema.mor.barn.termindato.validation.required'];
const invalidDateErrorMessage = texts['skjema.mor.barn.termindato.validation.pattern'];
const minDateErrorMessage = texts['skjema.mor.barn.termindato.validation.minDate'];
const submitButtonLabel = texts['skjema.next'];

const defaultProps: TermindatoFormProps = {
    defaultTermindato: '',
    onSubmit: () => undefined,
    onCancel: () => undefined,
};

test('should have no a11y violations', async () => {
    const { container } = render(<TermindatoForm {...defaultProps} />);

    const results = await runAxe(container);
    expect(results.violations).toHaveLength(0);
});

test('should set default value', async () => {
    render(<TermindatoForm {...defaultProps} defaultTermindato="2020-11-11" />);

    const termindatoInput = screen.getByLabelText(termindatoLabel) as HTMLInputElement;
    expect(termindatoInput.value).toBe('11.11.2020');
});

test('should show required error', async () => {
    render(<TermindatoForm {...defaultProps} />);

    fireEvent.click(screen.getByText(submitButtonLabel));

    await waitFor(() => {
        expect(screen.getByText(requiredErrorMessage)).not.toBeNull();
    });
});

test('should show error for invalid date', async () => {
    render(<TermindatoForm {...defaultProps} />);

    const termindatoInput = screen.getByLabelText(termindatoLabel) as HTMLInputElement;
    const submitButton = screen.getByText(submitButtonLabel);

    // uses .focus() to trigger onBlur
    termindatoInput.focus();
    fireEvent.change(termindatoInput, { target: { value: '31.13.2020' } });
    submitButton.focus();
    fireEvent.click(submitButton);

    await waitFor(() => {
        expect(screen.getByText(invalidDateErrorMessage)).not.toBeNull();
    });
});

test('should show error for date too far in the future', async () => {
    render(<TermindatoForm {...defaultProps} defaultTermindato={getNDaysInTheFuture(200)} />);

    fireEvent.click(screen.getByText(submitButtonLabel));

    await waitFor(() => {
        expect(
            screen.getByText(
                texts['skjema.mor.barn.termindato.validation.beforeWeek22'].replace(
                    '{weekNr}',
                    '11',
                ),
            ),
        ).not.toBeNull();
    });
});

test('should accept a due date close to the latest allowed date', async () => {
    const onSubmit = vi.fn();
    const termindato = getNDaysInTheFuture(DAYS_IN_EIGHTEEN_WEEKS_PLUS_3 - 2);

    render(
        <TermindatoForm
            {...defaultProps}
            defaultTermindato={termindato}
            onSubmit={onSubmit}
        />,
    );

    fireEvent.click(screen.getByText(submitButtonLabel));

    await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith({ termindato });
    });
});

test('should show the week 22 error just beyond the latest allowed date', async () => {
    const termindato = getNDaysInTheFuture(DAYS_IN_EIGHTEEN_WEEKS_PLUS_3 + 2);

    render(<TermindatoForm {...defaultProps} defaultTermindato={termindato} />);

    fireEvent.click(screen.getByText(submitButtonLabel));

    await waitFor(() => {
        expect(
            screen.getByText(
                texts['skjema.mor.barn.termindato.validation.beforeWeek22'].replace(
                    '{weekNr}',
                    '21',
                ),
            ),
        ).not.toBeNull();
    });
});

test('should accept a due date at the earliest allowed date', async () => {
    const onSubmit = vi.fn();
    const termindato = getNDaysInThePast(DAYS_IN_THREE_WEEKS);

    render(
        <TermindatoForm
            {...defaultProps}
            defaultTermindato={termindato}
            onSubmit={onSubmit}
        />,
    );

    fireEvent.click(screen.getByText(submitButtonLabel));

    await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith({ termindato });
    });
});

test('should show error for date too far in the past', async () => {
    render(
        <TermindatoForm
            {...defaultProps}
            defaultTermindato={getNDaysInThePast(DAYS_IN_THREE_WEEKS + 1)}
        />,
    );

    fireEvent.click(screen.getByText(submitButtonLabel));

    await waitFor(() => {
        expect(screen.getByText(minDateErrorMessage)).not.toBeNull();
    });
});
