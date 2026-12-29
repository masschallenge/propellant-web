import { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MultiComboBox } from './MultiComboBox';
import { Sheet } from '../Sheet/Sheet';

afterEach(cleanup);

const OPTIONS = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta'].map((name) => ({
  value: name.toLowerCase(),
  label: name,
}));

describe('MultiComboBox outlined chips and kept placeholder', () => {
  it('draws outlined chips on the page background', () => {
    render(<MultiComboBox label="Tags" options={OPTIONS} value={['alpha']} chipTone="outlined" />);

    const chipClasses = screen.getByText('Alpha').parentElement?.className ?? '';
    expect(chipClasses).toContain('var(--separator-strong)');
    expect(chipClasses).toContain('bg-[var(--bg)]');
  });

  it('keeps neutral chips filled by default', () => {
    render(<MultiComboBox label="Tags" options={OPTIONS} value={['alpha']} />);

    const chipClasses = screen.getByText('Alpha').parentElement?.className ?? '';
    expect(chipClasses).not.toContain('var(--separator-strong)');
  });

  it('shows only the count for screen readers by default once something is chosen', () => {
    render(
      <MultiComboBox label="Tags" options={OPTIONS} value={['alpha']} placeholder="Add a tag" />,
    );

    expect(screen.queryByText('Add a tag')).toBeNull();
  });

  it('keeps the placeholder after the chips and still announces the count', () => {
    render(
      <MultiComboBox
        label="Tags"
        options={OPTIONS}
        value={['alpha', 'beta']}
        placeholder="Add a tag"
        keepPlaceholder
      />,
    );

    const combobox = screen.getByRole('combobox', { name: 'Tags' });
    expect(screen.getByText('Add a tag')).toHaveAttribute('aria-hidden', 'true');
    expect(within(combobox).getByText('2 selected')).toHaveClass('sr-only');
  });

  it('shows the kept placeholder once when nothing is chosen', () => {
    render(
      <MultiComboBox
        label="Tags"
        options={OPTIONS}
        value={[]}
        placeholder="Add a tag"
        keepPlaceholder
      />,
    );

    expect(screen.getAllByText('Add a tag')).toHaveLength(1);
  });
});

describe('MultiComboBox chips', () => {
  it('shows the placeholder until something is chosen', () => {
    render(
      <MultiComboBox label="Industries" options={OPTIONS} value={[]} placeholder="None yet" />,
    );

    expect(screen.getByRole('combobox', { name: 'Industries' })).toHaveTextContent('None yet');
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
  });

  it('shows each chosen value as a chip with its own remove button', async () => {
    const handleChange = vi.fn();
    render(
      <MultiComboBox
        label="Industries"
        options={OPTIONS}
        value={['alpha', 'gamma']}
        onChange={handleChange}
      />,
    );

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Gamma')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Industries' })).toHaveTextContent('2 selected');
    expect(screen.queryByText(/more$/)).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Remove Alpha' }));

    expect(handleChange).toHaveBeenCalledWith(['gamma']);
  });

  it('removes a chip from the keyboard', async () => {
    const handleChange = vi.fn();
    render(
      <MultiComboBox
        label="Industries"
        options={OPTIONS}
        value={['beta']}
        onChange={handleChange}
      />,
    );

    screen.getByRole('button', { name: 'Remove Beta' }).focus();
    await userEvent.keyboard('{Enter}');

    expect(handleChange).toHaveBeenCalledWith([]);
  });

  it('collapses past five chips behind a +N more toggle', async () => {
    render(
      <MultiComboBox
        label="Industries"
        options={OPTIONS}
        value={OPTIONS.map((option) => option.value)}
      />,
    );

    const toggle = screen.getByRole('button', { name: '+2 more' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getAllByRole('button', { name: /^Remove/ })).toHaveLength(5);
    expect(screen.queryByText('Zeta')).toBeNull();

    await userEvent.click(toggle);

    expect(screen.getAllByRole('button', { name: /^Remove/ })).toHaveLength(7);
    expect(screen.getByText('Eta')).toBeInTheDocument();
    const collapse = screen.getByRole('button', { name: 'Show fewer' });
    expect(collapse).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps opening the option list from the combobox', async () => {
    const handleChange = vi.fn();
    render(
      <MultiComboBox
        label="Industries"
        options={OPTIONS}
        value={['alpha']}
        onChange={handleChange}
      />,
    );

    await userEvent.click(screen.getByRole('combobox', { name: 'Industries' }));
    const listbox = screen.getByRole('listbox');
    await userEvent.click(within(listbox).getByRole('option', { name: /Beta/ }));

    expect(handleChange).toHaveBeenCalledWith(['alpha', 'beta']);
  });

  it('disables chip removal when the field is disabled', () => {
    render(<MultiComboBox label="Industries" options={OPTIONS} value={['alpha']} disabled />);

    expect(screen.getByRole('button', { name: 'Remove Alpha' })).toBeDisabled();
  });
});

describe('MultiComboBox nested options', () => {
  const TREE = [
    { value: 'health', label: 'Health' },
    { value: 'digital', label: 'Digital health', parent: 'health', sub: 'Health' },
    { value: 'devices', label: 'Medical devices', parent: 'health' },
    { value: 'energy', label: 'Energy' },
  ];

  it('folds children under their parent until it is expanded', async () => {
    render(<MultiComboBox label="Industries" options={TREE} value={[]} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Industries' }));

    expect(screen.getByRole('option', { name: /^Health, 2 sub-options, collapsed/ })).toBeVisible();
    expect(screen.queryByRole('option', { name: /Digital health/ })).toBeNull();

    await userEvent.click(screen.getByTestId('ms-expand-health'));

    expect(screen.getByRole('option', { name: /^Health, 2 sub-options, expanded/ })).toBeVisible();
    expect(screen.getByRole('option', { name: 'Digital health' })).toHaveTextContent(
      /^Digital health$/,
    );
    expect(screen.getByRole('option', { name: 'Medical devices' })).toBeVisible();
  });

  it('expands and folds from the keyboard without choosing the parent', async () => {
    const handleChange = vi.fn();
    render(<MultiComboBox label="Industries" options={TREE} value={[]} onChange={handleChange} />);
    const trigger = screen.getByRole('combobox', { name: 'Industries' });
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    trigger.focus();
    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByRole('option', { name: 'Digital health' })).toBeVisible();
    expect(handleChange).not.toHaveBeenCalled();

    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.queryByRole('option', { name: 'Digital health' })).toBeNull();
  });

  it('opens a parent whose child is chosen, and lists search matches flat', async () => {
    render(<MultiComboBox label="Industries" options={TREE} value={['devices']} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Industries' }));
    expect(screen.getByRole('option', { name: 'Medical devices' })).toBeVisible();

    await userEvent.type(screen.getByRole('textbox', { name: 'Search options' }), 'digital');

    expect(screen.getByRole('option', { name: /^Digital health/ })).toHaveTextContent(
      'Digital healthHealth',
    );
    expect(screen.queryByRole('option', { name: /^Health/ })).toBeNull();
  });

  it('chooses the parent alone when its row is clicked', async () => {
    const handleChange = vi.fn();
    render(<MultiComboBox label="Industries" options={TREE} value={[]} onChange={handleChange} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Industries' }));
    await userEvent.click(screen.getByRole('option', { name: /^Health/ }));

    expect(handleChange).toHaveBeenCalledWith(['health']);
  });
});

describe('MultiComboBox Escape inside a Sheet', () => {
  it('closes only the listbox, keeps the choice and the dialog, and returns focus', async () => {
    const handleClose = vi.fn();
    const ChoosingInModal = () => {
      const [chosen, setChosen] = useState<string[]>([]);
      return (
        <Sheet open title="Industries and expertise" onClose={handleClose}>
          <MultiComboBox label="Industries" options={OPTIONS} value={chosen} onChange={setChosen} />
        </Sheet>
      );
    };
    render(<ChoosingInModal />);
    const trigger = screen.getByRole('combobox', { name: /^Industries/ });
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('option', { name: /Beta/ }));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await userEvent.keyboard('{Escape}');

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
    expect(handleClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Industries and expertise' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Remove Beta/ })).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});

describe('MultiComboBox chip tone and markers', () => {
  const SearchMark = () => <svg data-testid="search-mark" />;
  const MARKED = [
    {
      value: 'climate',
      label: 'Climate',
      marker: { icon: <SearchMark />, label: 'from search' },
    },
    { value: 'health', label: 'Healthcare' },
  ];

  const chipFor = (label: string) =>
    screen.getByText(label).closest('span[class*="rounded"]') as HTMLElement;

  it('keeps neutral chips by default', () => {
    render(<MultiComboBox label="Tags" options={MARKED} value={['health']} />);
    expect(chipFor('Healthcare').className).not.toContain('--tint');
    expect(screen.getByText('Healthcare')).toHaveClass('font-normal');
  });

  it('tints the chip colours without changing the weight or the token state', () => {
    render(<MultiComboBox label="Tags" options={MARKED} value={['health']} chipTone="tint" />);
    const chip = chipFor('Healthcare');
    expect(chip.className).toContain('[--token-fill:var(--tint-fill)]');
    expect(chip.className).toContain('[--token-label:var(--tint)]');
    expect(chip.className).not.toContain('bg-[var(--tint-fill)]');
    expect(screen.getByText('Healthcare')).toHaveClass('font-normal');
    expect(screen.getByText('Healthcare')).not.toHaveClass('font-semibold');
    expect(screen.getByRole('button', { name: 'Remove Healthcare' })).not.toHaveAttribute(
      'aria-pressed',
    );
  });

  it('adds the marker label to the chip and its remove button', async () => {
    const handleChange = vi.fn();
    render(
      <MultiComboBox
        label="Tags"
        options={MARKED}
        value={['climate', 'health']}
        onChange={handleChange}
      />,
    );

    expect(screen.getByText('Climate, from search')).toHaveClass('sr-only');
    expect(screen.getAllByTestId('search-mark')).toHaveLength(1);
    screen.getByRole('button', { name: 'Remove Climate, from search' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(handleChange).toHaveBeenCalledWith(['health']);
  });

  it('shows the marker on the option and in its accessible name', async () => {
    render(<MultiComboBox label="Tags" options={MARKED} value={[]} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Tags' }));

    const option = screen.getByRole('option', { name: 'Climate, from search' });
    expect(within(option).getByTestId('search-mark').parentElement).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(screen.getByRole('option', { name: 'Healthcare' })).toBeVisible();
  });

  it('looks each chip option up without scanning the options list', () => {
    const options = [...MARKED];
    const scan = vi.spyOn(options, 'find');
    render(<MultiComboBox label="Tags" options={options} value={['climate', 'health']} />);

    expect(scan).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Remove Climate, from search' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Healthcare' })).toBeInTheDocument();
  });

  it('shows the option label once and hides it when the marker name replaces it', async () => {
    render(<MultiComboBox label="Tags" options={MARKED} value={[]} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Tags' }));

    const marked = screen.getByRole('option', { name: 'Climate, from search' });
    expect(within(marked).getAllByText('Climate')).toHaveLength(1);
    expect(within(marked).getByText('Climate')).toHaveAttribute('aria-hidden', 'true');
    expect(within(marked).getByText('Climate, from search')).toHaveClass('sr-only');
    expect(
      within(screen.getByRole('option', { name: 'Healthcare' })).getByText('Healthcare'),
    ).not.toHaveAttribute('aria-hidden');
  });
});

describe('MultiComboBox panel width', () => {
  const longOptions = [
    { value: 'health-it', label: 'Healthcare IT and digital health' },
    { value: 'devices', label: 'Medical devices' },
  ];

  it('caps the default panel at 22.5rem and lets content mode reach the viewport', async () => {
    const { unmount } = render(<MultiComboBox label="Sub-industries" options={longOptions} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Sub-industries' }));
    const defaultPanel = (await screen.findByRole('listbox')).parentElement as HTMLElement;
    expect(defaultPanel.style.width).toBe('max-content');
    expect(defaultPanel.style.minWidth).toContain('16.25rem');
    expect(defaultPanel.style.maxWidth).toContain('22.5rem');
    expect(screen.getByText('Healthcare IT and digital health')).not.toHaveClass('truncate');
    unmount();

    render(<MultiComboBox label="Sub-industries" panelWidth="content" options={longOptions} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Sub-industries' }));
    const contentPanel = (await screen.findByRole('listbox')).parentElement as HTMLElement;
    expect(contentPanel.style.width).toBe('max-content');
    expect(contentPanel.style.maxWidth).toBe('calc(-16px + 100vw)');
  });
});

describe('MultiComboBox md-lg size', () => {
  it('draws the field at the 36px control height with callout text', () => {
    render(<MultiComboBox label="Industries" options={OPTIONS} value={[]} size="md-lg" />);
    const field = screen.getByRole('combobox', { name: 'Industries' }).closest('.propellant-field');
    expect(field).toHaveClass('min-h-[var(--control-md-lg)]', 'text-callout');
  });
});

describe('MultiComboBox aria-describedby', () => {
  it('adds the app description ahead of its own hint', () => {
    render(
      <>
        <p id="carried-note">From your Traction 2026 application</p>
        <MultiComboBox
          ariaLabel="Care settings"
          hint="Pick any."
          aria-describedby="carried-note"
          options={OPTIONS}
        />
      </>,
    );
    expect(screen.getByRole('combobox', { name: 'Care settings' })).toHaveAccessibleDescription(
      'From your Traction 2026 application Pick any.',
    );
  });

  it('stays undescribed without a hint or an app description', () => {
    render(<MultiComboBox ariaLabel="Care settings" options={OPTIONS} />);
    expect(screen.getByRole('combobox', { name: 'Care settings' })).not.toHaveAttribute(
      'aria-describedby',
    );
  });
});
