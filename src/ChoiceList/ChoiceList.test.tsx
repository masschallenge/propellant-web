import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChoiceList } from './ChoiceList';

afterEach(cleanup);

const OPTIONS = [
  { value: 'morning', label: 'Morning session', hint: '9:00 AM to 12:00 PM' },
  { value: 'afternoon', label: 'Afternoon session' },
  { value: 'evening', label: 'Evening session', disabled: true },
];

describe('ChoiceList single selection', () => {
  it('names the group by its legend and shares one input name across the rows', () => {
    render(<ChoiceList legend="Judging session" options={OPTIONS} />);
    const group = screen.getByRole('group', { name: 'Judging session' });
    const radios = screen.getAllByRole('radio');
    expect(group).toBeInTheDocument();
    expect(radios).toHaveLength(3);
    expect(new Set(radios.map((radio) => radio.getAttribute('name'))).size).toBe(1);
  });

  it('keeps the hint as the row description', () => {
    render(<ChoiceList legend="Judging session" options={OPTIONS} />);
    expect(screen.getByRole('radio', { name: 'Morning session' })).toHaveAccessibleDescription(
      '9:00 AM to 12:00 PM',
    );
  });

  it('selects one row at a time when uncontrolled', async () => {
    const onChange = vi.fn();
    render(<ChoiceList legend="Judging session" options={OPTIONS} onChange={onChange} />);
    await userEvent.click(screen.getByRole('radio', { name: /Morning session/ }));
    await userEvent.click(screen.getByRole('radio', { name: /Afternoon session/ }));
    expect(screen.getByRole('radio', { name: /Morning session/ })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /Afternoon session/ })).toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith('afternoon');
  });

  it('follows a controlled value and reports the request without changing it', async () => {
    const onChange = vi.fn();
    render(
      <ChoiceList legend="Judging session" options={OPTIONS} value="morning" onChange={onChange} />,
    );
    await userEvent.click(screen.getByRole('radio', { name: /Afternoon session/ }));
    expect(onChange).toHaveBeenCalledWith('afternoon');
    expect(screen.getByRole('radio', { name: /Morning session/ })).toBeChecked();
  });

  it('does not choose a disabled row', async () => {
    const onChange = vi.fn();
    render(<ChoiceList legend="Judging session" options={OPTIONS} onChange={onChange} />);
    await userEvent.click(screen.getByRole('radio', { name: /Evening session/ }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('ChoiceList multiple selection', () => {
  it('does not toggle a disabled row', async () => {
    const onChange = vi.fn();
    render(
      <ChoiceList
        legend="Sessions"
        options={OPTIONS}
        selectionMode="multiple"
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('checkbox', { name: /Evening session/ }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('checkbox', { name: /Evening session/ })).not.toBeChecked();
  });

  it('toggles rows and reports the full list', async () => {
    const onChange = vi.fn();
    render(
      <ChoiceList
        legend="Sessions"
        options={OPTIONS}
        selectionMode="multiple"
        defaultValue={['morning']}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('checkbox', { name: /Afternoon session/ }));
    expect(onChange).toHaveBeenLastCalledWith(['morning', 'afternoon']);
    await userEvent.click(screen.getByRole('checkbox', { name: /Morning session/ }));
    expect(onChange).toHaveBeenLastCalledWith(['afternoon']);
    expect(screen.getByRole('checkbox', { name: /Morning session/ })).not.toBeChecked();
  });
});

describe('ChoiceList notes', () => {
  it('describes the group by its description and error', () => {
    render(
      <ChoiceList
        legend="Judging session"
        options={OPTIONS}
        description="Pick the session you prefer."
        error="Choose a session to continue."
      />,
    );
    expect(screen.getByRole('group', { name: 'Judging session' })).toHaveAccessibleDescription(
      'Pick the session you prefer. Choose a session to continue.',
    );
  });

  it('adds no description when there is no description or error', () => {
    render(<ChoiceList legend="Judging session" options={OPTIONS} />);
    expect(screen.getByRole('group', { name: 'Judging session' })).not.toHaveAttribute(
      'aria-describedby',
    );
  });

  it('separates rows with token hairlines and no raw colors', () => {
    render(<ChoiceList legend="Judging session" options={OPTIONS} />);
    const row = screen.getByRole('radio', { name: /Morning session/ }).closest('label');
    expect(row?.className).toContain('border-[var(--separator)]');
    expect(row?.className).not.toMatch(/#[0-9a-f]{3,6}/i);
  });
});
