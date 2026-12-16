import { describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReadingForm from '../src/components/ReadingForm.jsx';
import { todayISO } from '../src/utils/date.js';

const setup = (props = {}) => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onCancel = vi.fn();
  const user = userEvent.setup();
  render(<ReadingForm onSubmit={onSubmit} onCancel={onCancel} {...props} />);
  return { user, onSubmit, onCancel };
};

const valueInput = () => screen.getByLabelText(/glucose value/i);
const submit = (user) => user.click(screen.getByRole('button', { name: /save reading/i }));

describe('ReadingForm', () => {
  test('renders labelled date, time slot and value fields with submit and cancel', () => {
    setup();
    expect(screen.getByLabelText(/^date$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/time slot/i)).toBeInTheDocument();
    expect(valueInput()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save reading/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner',
    ]);
  });

  test('empty value shows "Please enter a glucose value." and does not submit', async () => {
    const { user, onSubmit } = setup();
    await submit(user);
    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(valueInput()).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test.each([['39'], ['601']])('value %s shows the range error', async (v) => {
    const { user, onSubmit } = setup();
    await user.type(valueInput(), v);
    await submit(user);
    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('decimal value is rejected', async () => {
    const { user, onSubmit } = setup();
    await user.type(valueInput(), '110.5');
    await submit(user);
    expect(await screen.findByText('Value must be a whole number.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('future date shows an error', async () => {
    const { user, onSubmit } = setup({ initialValues: { date: '2999-01-01' } });
    await user.type(valueInput(), '120');
    await submit(user);
    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits a numeric payload for valid input', async () => {
    const { user, onSubmit } = setup({ initialValues: { date: todayISO(), slot: 'AFTER_LUNCH' } });
    await user.type(valueInput(), '132');
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ date: todayISO(), slot: 'AFTER_LUNCH', value: 132 }));
  });

  test('typing clears the field error', async () => {
    const { user } = setup();
    await submit(user);
    await screen.findByText('Please enter a glucose value.');
    await user.type(valueInput(), '1');
    expect(screen.queryByText('Please enter a glucose value.')).not.toBeInTheDocument();
  });

  test('warns about an already-logged slot using fetchExisting, and blocks the duplicate', async () => {
    const fetchExisting = vi.fn().mockResolvedValue([{ id: 'a', slot: 'AFTER_LUNCH', value: 100 }]);
    const { user, onSubmit } = setup({ initialValues: { date: todayISO(), slot: 'AFTER_LUNCH' }, fetchExisting });

    expect(await screen.findByRole('option', { name: /after lunch – already logged/i })).toBeInTheDocument();
    expect(screen.getByText(/1 of 4 readings logged/i)).toBeInTheDocument();

    await user.type(valueInput(), '120');
    await submit(user);
    expect(await screen.findByText('You already have an After lunch reading for this date.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('when editing, the reading being edited is not treated as a duplicate of itself', async () => {
    const fetchExisting = vi.fn().mockResolvedValue([{ id: 'me', slot: 'AFTER_LUNCH', value: 100 }]);
    const { user, onSubmit } = setup({
      initialValues: { date: todayISO(), slot: 'AFTER_LUNCH', value: 100 },
      editingId: 'me',
      fetchExisting,
    });
    await waitFor(() => expect(fetchExisting).toHaveBeenCalled());
    await user.clear(valueInput());
    await user.type(valueInput(), '125');
    await submit(user);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ value: 125, slot: 'AFTER_LUNCH' })));
  });

  test('shows server-side field errors returned by the API', async () => {
    const err = { response: { status: 409, data: { message: 'x', errors: { slot: 'You already have a Morning (fasting) reading for this date.' } } } };
    const { user } = setup({ onSubmit: vi.fn().mockRejectedValue(err) });
    await user.type(valueInput(), '100');
    await submit(user);
    expect(await screen.findByText('You already have a Morning (fasting) reading for this date.')).toBeInTheDocument();
  });

  test('cancel calls onCancel', async () => {
    const { user, onCancel } = setup();
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalled();
  });
});

describe('ReadingForm slot defaults', () => {
  test('with no requested slot, defaults to the first slot that is still free', async () => {
    const fetchExisting = vi.fn().mockResolvedValue([
      { id: 'a', slot: 'MORNING', value: 100 },
      { id: 'b', slot: 'AFTER_BREAKFAST', value: 130 },
    ]);
    setup({ initialValues: { date: todayISO() }, fetchExisting });
    await waitFor(() => expect(screen.getByLabelText(/time slot/i)).toHaveValue('AFTER_LUNCH'));
  });
});
