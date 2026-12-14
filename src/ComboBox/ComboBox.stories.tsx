import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { SingleComboBox } from './SingleComboBox';
import { appearance, content, events, hide, state } from '../../.storybook/controls';

const options = [
  { value: 'boston', label: 'Boston', sub: 'Eastern time' },
  { value: 'austin', label: 'Austin', sub: 'Central time' },
  { value: 'geneva', label: 'Geneva', sub: 'Central European time' },
];

const meta = {
  title: 'Components/Inputs/SingleComboBox',
  component: SingleComboBox,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Single select on the field shell with a filter field at the top of a portalled menu on the elevated surface. Groups use footnote headers, the highlighted row fills with the tint, and the chosen row carries a check.',
          'Sizes match `TextField`: `sm`, `md` (the default), `md-lg` (36px with callout text) and `lg`.',
          '',
          "Import: `import { ComboBox } from '@masschallenge/propellant-web'`",
        ].join('\n'),
      },
      canvas: { layout: 'padded' },
      story: { height: '480px' },
    },
  },
  args: { label: 'Program location', placeholder: 'Choose a location', options, onChange: fn() },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'md-lg', 'lg'], ...appearance },
    panelWidth: { control: 'inline-radio', options: ['trigger', 'content'], ...appearance },
    clearable: { control: 'boolean', ...appearance },
    invalid: { control: 'boolean', ...state },
    disabled: { control: 'boolean', ...state },
    label: { control: 'text', ...content },
    onChange: { ...events },
    className: hide,
  },
} satisfies Meta<typeof SingleComboBox>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Clearable: Story = { args: { clearable: true, defaultValue: 'austin' } };
export const Invalid: Story = { args: { invalid: true, hint: 'Choose where the program runs' } };
export const Disabled: Story = { args: { disabled: true } };
export const OpenAndFilter: Story = {
  tags: ['interaction', '!autodocs'],
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'));
    const listbox = await within(document.body).findByRole('listbox');
    await userEvent.click(within(listbox).getByText('Austin'));
    await expect(args.onChange).toHaveBeenCalledWith('austin');
  },
};

const judgeOptions = [
  { value: 'ana', label: 'Ana Silva', sub: '1 panel', group: 'Available judges' },
  { value: 'ben', label: 'Ben Okafor', sub: '0 panels', group: 'Available judges' },
  {
    value: 'cy',
    label: 'Cy Moreau',
    sub: '2 panels',
    detail: 'Needs override: already holds the max panels for this round',
    group: 'Other judges',
  },
];

export const Grouped: Story = {
  tags: ['interaction', '!autodocs'],
  args: { label: 'Judge', placeholder: 'Add a judge', options: judgeOptions },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'));
    const listbox = await within(document.body).findByRole('listbox');
    await expect(within(listbox).getByRole('group', { name: 'Available judges' })).toBeVisible();
    await expect(within(listbox).getByText(/Needs override/)).toBeVisible();
    await userEvent.click(within(listbox).getByText('Cy Moreau'));
    await expect(args.onChange).toHaveBeenCalledWith('cy');
  },
};

export const LockedWithReasons: Story = {
  tags: ['interaction', '!autodocs'],
  args: {
    label: 'Judge',
    placeholder: 'Add a judge',
    options: [
      ...judgeOptions,
      {
        value: 'di',
        label: 'Di Park',
        sub: '1 panel',
        detail: ['Cannot add: On Midday panel 1 at the same time', 'No matching industry'],
        group: 'Other judges',
        disabled: true,
      },
    ],
  },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'));
    const listbox = await within(document.body).findByRole('listbox');
    await expect(within(listbox).getByText('No matching industry')).toBeVisible();
    await userEvent.click(within(listbox).getByText('Di Park'));
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

const subIndustryOptions = [
  { value: 'health-it', label: 'Healthcare IT and digital health' },
  { value: 'devices', label: 'Medical devices and diagnostics' },
  { value: 'biotech', label: 'Biotechnology and pharmaceuticals' },
  { value: 'climate', label: 'Climate' },
];

export const ContentWidthPanel: Story = {
  tags: ['interaction', '!autodocs'],
  args: {
    label: undefined,
    ariaLabel: 'Sub-industry',
    placeholder: 'All sub-industries',
    size: 'sm',
    panelWidth: 'content',
    options: subIndustryOptions,
    className: 'w-44',
  },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox');
    await userEvent.click(trigger);
    const listbox = await within(document.body).findByRole('listbox');
    const panel = listbox.parentElement as HTMLElement;
    const label = within(listbox).getByText('Healthcare IT and digital health');
    await waitFor(() => expect(panel.style.visibility).toBe('visible'));
    const panelRect = panel.getBoundingClientRect();
    await expect(panelRect.width).toBeGreaterThan(trigger.getBoundingClientRect().width);
    await expect(panelRect.left).toBeGreaterThanOrEqual(0);
    await expect(panelRect.right).toBeLessThanOrEqual(window.innerWidth);
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  },
};

export const LongLabels: Story = {
  args: {
    label: undefined,
    ariaLabel: 'Country code',
    placeholder: 'Code',
    size: 'sm',
    className: 'w-28',
    options: [
      { value: 'af', label: 'Afghanistan', sub: '+93' },
      { value: 'cd', label: 'Congo, The Democratic Republic of the', sub: '+243' },
      { value: 'us', label: 'United States', sub: '+1' },
    ],
  },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox');
    await userEvent.click(trigger);
    const listbox = await within(document.body).findByRole('listbox');
    const panel = listbox.parentElement as HTMLElement;
    await waitFor(() => expect(panel.style.visibility).toBe('visible'));
    await expect(panel.getBoundingClientRect().width).toBeGreaterThan(
      trigger.getBoundingClientRect().width,
    );
    const label = within(listbox).getByText('Congo, The Democratic Republic of the');
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  },
};
