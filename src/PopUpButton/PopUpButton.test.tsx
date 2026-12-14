import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PopUpButton } from './PopUpButton';

afterEach(cleanup);

const options = [
  { value: 'advance', label: 'Advance', description: 'Strong fit, move on' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'decline', label: 'Do not advance', description: 'Not a fit this cycle' },
];

const renderSelect = (props: Partial<Parameters<typeof PopUpButton>[0]> = {}) => {
  const onChange = vi.fn();
  render(
    <PopUpButton ariaLabel="Recommendation" options={options} onChange={onChange} {...props} />,
  );
  return { onChange, trigger: screen.getByRole('combobox', { name: 'Recommendation' }) };
};

describe('PopUpButton option descriptions', () => {
  it('names each option by its label and describes it with its help text', () => {
    const { trigger } = renderSelect();

    fireEvent.click(trigger);

    const advance = screen.getByRole('option', { name: 'Advance' });
    expect(advance).toHaveAccessibleDescription('Strong fit, move on');
    expect(screen.getByRole('option', { name: 'Maybe' })).not.toHaveAttribute('aria-describedby');
    expect(screen.getByRole('listbox').style.minWidth).toContain('16.25rem');
  });

  it('is never narrower than the trigger or 15rem when no option has a description', () => {
    const triggerRect = { left: 0, top: 0, bottom: 36, right: 300, width: 300, height: 36 };
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ ...triggerRect, x: 0, y: 0, toJSON: () => triggerRect } as DOMRect);
    const { trigger } = renderSelect({ options: [{ value: 'a', label: 'Alpha' }] });

    fireEvent.click(trigger);

    const listbox = screen.getByRole('listbox');
    expect(listbox.style.minWidth).toBe('max(300px, 15rem)');
    expect(listbox.style.width).toBe('max-content');
    rectSpy.mockRestore();
  });

  it('sizes the menu to its content with a capped width and no truncation', () => {
    const { trigger } = renderSelect({
      options: [
        { value: 'long', label: 'Blue Cross Blue Shield of Massachusetts Health Equity Fund' },
      ],
    });

    fireEvent.click(trigger);

    const listbox = screen.getByRole('listbox');
    expect(listbox.style.width).toBe('max-content');
    expect(listbox.style.maxWidth).toContain('22.5rem');
    expect(screen.getByText(/Blue Cross/)).not.toHaveClass('truncate');
    expect(screen.getByText(/Blue Cross/)).toHaveClass('break-words');
  });

  it('sizes the tag menu to its content with a capped width and no truncation', () => {
    render(
      <PopUpButton
        ariaLabel="Focus areas"
        options={[{ value: 'agri', label: 'Regenerative agriculture, agritech and urban farming' }]}
        tagValues={[]}
        onTagsChange={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('combobox'));

    const listbox = screen.getByRole('listbox');
    expect(listbox.style.width).toBe('max-content');
    expect(listbox.style.maxWidth).toContain('22.5rem');
    expect(listbox.style.minWidth).toContain('15rem');
    expect(screen.getByText(/Regenerative/)).not.toHaveClass('truncate');
  });
});

describe('PopUpButton tone and size', () => {
  it('tints the trigger with the tone fill', () => {
    const { trigger } = renderSelect({ tone: 'warning', value: 'maybe' });

    expect(trigger).toHaveAttribute('data-tone', 'warning');
    expect(trigger.style.backgroundColor).toBe('var(--warning-fill)');
  });

  it('leaves a neutral trigger on the default field background', () => {
    const { trigger } = renderSelect();

    expect(trigger.style.backgroundColor).toBe('');
  });

  it('renders a dense trigger and a wider footnote menu at xs', () => {
    const { trigger } = renderSelect({ size: 'xs', options: [{ value: 'a', label: 'Alpha' }] });

    fireEvent.click(trigger);

    expect(trigger).toHaveClass('min-h-[var(--control-sm)]', 'text-footnote');
    expect(screen.getByRole('listbox')).toHaveClass('text-footnote');
  });

  it('sizes the default trigger to the medium control height', () => {
    const { trigger } = renderSelect();

    expect(trigger).toHaveClass('propellant-field', 'min-h-[var(--control-md)]', 'text-callout');
  });
});

describe('PopUpButton keyboard', () => {
  it('opens on the chosen value and moves with arrows, Home and End', () => {
    const { trigger } = renderSelect({ value: 'maybe' });

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(trigger).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id);

    fireEvent.keyDown(trigger, { key: 'End' });
    expect(trigger).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[2].id);
    fireEvent.keyDown(trigger, { key: 'Home' });
    expect(trigger).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[0].id);
    fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    expect(trigger).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[2].id);
  });

  it('commits with Enter and keeps focus on the trigger', () => {
    const { trigger, onChange } = renderSelect();
    trigger.focus();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith('maybe');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('jumps by typed text, cycling on a repeated first letter', () => {
    vi.useFakeTimers();
    const { trigger } = renderSelect({
      options: [
        { value: 'a', label: 'Advance' },
        { value: 'm', label: 'Maybe' },
        { value: 'd', label: 'Do not advance' },
        { value: 'd2', label: 'Defer' },
      ],
    });

    fireEvent.keyDown(trigger, { key: 'd' });
    expect(trigger).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[2].id);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.keyDown(trigger, { key: 'd' });
    expect(trigger).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[3].id);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.keyDown(trigger, { key: 'm' });
    fireEvent.keyDown(trigger, { key: 'a' });
    expect(trigger).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id);
    fireEvent.keyDown(trigger, { key: 'z' });
    expect(trigger).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id);
    vi.useRealTimers();
  });

  it('closes on Escape without letting the key reach outer listeners', () => {
    const outer = vi.fn();
    window.addEventListener('keydown', outer);
    const { trigger } = renderSelect();

    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape' });

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(outer).not.toHaveBeenCalled();
    window.removeEventListener('keydown', outer);
  });

  it('closes when focus tabs away', () => {
    const { trigger } = renderSelect();

    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'Tab' });

    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('PopUpButton menu', () => {
  it('floats the menu on the elevated surface and highlights the active row with the tint', () => {
    const { trigger } = renderSelect({ value: 'maybe' });

    fireEvent.click(trigger);

    const listbox = screen.getByRole('listbox');
    expect(listbox).toHaveClass('bg-[var(--bg-elevated)]', 'shadow-[var(--shadow-float)]');
    expect(screen.getByRole('option', { name: 'Maybe' })).toHaveClass('bg-[var(--tint)]');
    fireEvent.mouseEnter(screen.getByRole('option', { name: 'Advance' }));
    expect(screen.getByRole('option', { name: 'Advance' })).toHaveClass('bg-[var(--tint)]');
    expect(screen.getByRole('option', { name: 'Maybe' })).not.toHaveClass('bg-[var(--tint)]');
    expect(screen.getByRole('option', { name: 'Maybe' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('PopUpButton tags', () => {
  const tagOptions = [
    { value: 'health', label: 'Healthcare' },
    { value: 'climate', label: 'Climate' },
    { value: 'fintech', label: 'Fintech' },
  ];

  it('adds a filtered option with Enter and removes chips by button or Backspace', () => {
    const onTagsChange = vi.fn();
    const { rerender } = render(
      <PopUpButton
        label="Industries"
        options={tagOptions}
        tagValues={['health']}
        onTagsChange={onTagsChange}
      />,
    );
    const input = screen.getByRole('textbox');

    fireEvent.change(input, { target: { value: 'cli' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onTagsChange).toHaveBeenLastCalledWith(['health', 'climate']);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Healthcare' }));
    expect(onTagsChange).toHaveBeenLastCalledWith([]);

    rerender(
      <PopUpButton
        label="Industries"
        options={tagOptions}
        tagValues={['health', 'fintech']}
        onTagsChange={onTagsChange}
      />,
    );
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Backspace' });
    expect(onTagsChange).toHaveBeenLastCalledWith(['health']);
  });
});

describe('PopUpButton pointer', () => {
  it('keeps focus on the trigger while an option is pressed and offers no empty choice', () => {
    const { trigger, onChange } = renderSelect({ value: 'advance' });
    trigger.focus();
    fireEvent.click(trigger);

    const maybe = screen.getByRole('option', { name: 'Maybe' });
    expect(fireEvent.mouseDown(maybe)).toBe(false);
    fireEvent.click(maybe);

    expect(onChange).toHaveBeenCalledWith('maybe');
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });
});

describe('PopUpButton indicator', () => {
  const chevronOf = (trigger: HTMLElement) =>
    trigger.querySelector('span[aria-hidden="true"]:last-child') as HTMLElement;

  it('keeps the up and down popup chevron by default', () => {
    render(<PopUpButton ariaLabel="Round" options={[{ value: 'one', label: 'One' }]} />);
    const chevron = chevronOf(screen.getByRole('combobox', { name: 'Round' }));
    expect(chevron).toHaveClass('ml-auto', 'text-[var(--label-tertiary)]');
    expect(chevron).not.toHaveClass('-mr-0.5');
    expect(chevron.querySelector('path')).toHaveAttribute('d', 'm8 9.5 4-4 4 4M8 14.5l4 4 4-4');
    expect(chevron.querySelector('svg')).not.toHaveClass('[stroke-width:var(--icon-stroke)]');
  });

  it('draws a single thinner chevron at the field inset when asked', () => {
    render(
      <PopUpButton
        ariaLabel="Input type"
        indicator="chevron"
        options={[{ value: 'one', label: 'One' }]}
      />,
    );
    const chevron = chevronOf(screen.getByRole('combobox', { name: 'Input type' }));
    expect(chevron).toHaveClass('ml-auto', 'text-[var(--label-secondary)]');
    expect(chevron).not.toHaveClass('-mr-0.5');
    expect(chevron.querySelector('path')).toHaveAttribute('d', 'm6 9 6 6 6-6');
    expect(chevron.querySelector('svg')).toHaveClass(
      'w-[var(--icon-sm)]',
      '[stroke-width:var(--icon-stroke)]',
    );
  });
});

describe('PopUpButton sm-md size', () => {
  it('draws a 32px trigger with 13px text and a 10px trailing inset', () => {
    render(
      <PopUpButton
        ariaLabel="Sub-industry"
        size="sm-md"
        indicator="chevron"
        options={[{ value: 'all', label: 'All sub-industries' }]}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Sub-industry' })).toHaveClass(
      'min-h-[var(--control-md)]',
      'text-subheadline',
      'pl-3',
      'pr-2.5',
    );
  });

  it('keeps sm and md as they were', () => {
    render(
      <>
        <PopUpButton ariaLabel="Small" size="sm" options={[{ value: 'one', label: 'One' }]} />
        <PopUpButton ariaLabel="Medium" options={[{ value: 'one', label: 'One' }]} />
      </>,
    );
    expect(screen.getByRole('combobox', { name: 'Small' })).toHaveClass(
      'min-h-[var(--control-sm)]',
      'px-2.5',
      'text-subheadline',
    );
    expect(screen.getByRole('combobox', { name: 'Medium' })).toHaveClass(
      'min-h-[var(--control-md)]',
      'px-3',
      'text-callout',
    );
  });
});
