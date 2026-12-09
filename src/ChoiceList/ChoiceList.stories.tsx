import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ChoiceList } from './ChoiceList';
import type { ChoiceListProps } from './ChoiceList';
import { appearance, content, hide, state } from '../../.storybook/controls';

const SESSION_OPTIONS = [
  { value: 'morning', label: 'Morning session', hint: '9:00 AM to 12:00 PM' },
  { value: 'afternoon', label: 'Afternoon session', hint: '1:00 PM to 4:00 PM' },
  { value: 'either', label: 'Either session' },
];

const meta = {
  title: 'Components/Inputs/ChoiceList',
  component: ChoiceList,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'One white card of radio or checkbox rows separated by hairlines, under a heading.',
          'Use it for a short list where each choice needs a label and an optional hint. For',
          'choices that need an icon, a badge or links, use `RadioCardGroup`.',
          '',
          "Import: `import { ChoiceList } from '@masschallenge/propellant-web'`",
        ].join('\n'),
      },
    },
  },
  args: { legend: 'Judging session', options: SESSION_OPTIONS },
  argTypes: {
    selectionMode: { control: 'inline-radio', options: ['single', 'multiple'], ...appearance },
    legend: { control: 'text', ...content },
    description: { control: 'text', ...content },
    error: { control: 'text', ...state },
    options: hide,
    value: hide,
    defaultValue: hide,
    onChange: hide,
    name: hide,
    className: hide,
  },
  decorators: [
    (Story) => (
      <div data-propellant className="max-w-xl bg-[var(--bg-grouped)] p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChoiceList>;
export default meta;
type Story = StoryObj<ChoiceListProps>;

export const Playground: Story = {
  args: { defaultValue: 'morning' },
  tags: ['interaction'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const afternoon = canvas.getByRole('radio', { name: /Afternoon session/ });
    await userEvent.click(afternoon);
    await expect(afternoon).toBeChecked();
    await expect(canvas.getByRole('radio', { name: /Morning session/ })).not.toBeChecked();
  },
};

export const Multiple: Story = {
  args: {
    legend: 'Which sessions can you join?',
    selectionMode: 'multiple',
    defaultValue: ['morning'],
    description: 'Choose every session that works for you.',
  },
  tags: ['interaction'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const afternoon = canvas.getByRole('checkbox', { name: /Afternoon session/ });
    await userEvent.click(afternoon);
    await expect(afternoon).toBeChecked();
    await expect(canvas.getByRole('checkbox', { name: /Morning session/ })).toBeChecked();
  },
};

export const WithError: Story = {
  args: { error: 'Choose a session to continue.' },
};

export const DisabledOption: Story = {
  args: {
    options: [...SESSION_OPTIONS.slice(0, 2), { ...SESSION_OPTIONS[2], disabled: true }],
  },
};
