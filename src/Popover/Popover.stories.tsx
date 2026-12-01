import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Popover } from './Popover';
import { Button } from '../Button/Button';
import { appearance, content, hide } from '../../.storybook/controls';

const PANEL = (
  <>
    <span className="text-headline text-[var(--label)]">Priya Raman</span>
    <span className="text-subheadline text-[var(--label-secondary)]">
      Judge, Round 2 · Healthcare cohort
    </span>
    <a
      className="text-callout font-medium text-[var(--tint)] rounded-[var(--corner-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-color)]"
      href="#priya"
    >
      Open judge profile
    </a>
  </>
);

const meta = {
  title: 'Components/Overlays/Popover',
  component: Popover,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Disclosure button that reveals a small labelled panel anchored under it. Closes on Escape (focus returns to the trigger) and on a press outside. Use Menu for lists of actions.',
          '',
          'Pass `anchorRef` with `open` and `onOpenChange` to open the panel from an element you already have, such as an account footer, with no trigger of its own. The panel opens above the anchor when there is no room below, takes focus when it opens and gives it back to the anchor on Escape. `width="wide"` gives a 26rem panel and `flush` drops the padding for edge to edge rows.',
          '',
          "Import: `import { Popover } from '@masschallenge/propellant-web'`",
        ].join('\n'),
        story: { height: '220px' },
      },
    },
  },
  args: { label: 'Priya Raman', panelLabel: 'Judge details', children: PANEL },
  argTypes: {
    align: { control: 'inline-radio', options: ['start', 'end'], ...appearance },
    width: { control: 'inline-radio', options: ['regular', 'wide'], ...appearance },
    flush: { control: 'boolean', ...appearance },
    label: { control: 'text', ...content },
    panelLabel: { control: 'text', ...content },
    children: hide,
    iconTrailing: hide,
    className: hide,
    anchorRef: hide,
    open: hide,
    onOpenChange: hide,
  },
  render: (args) => (
    <div style={{ minHeight: 200 }}>
      <Popover {...args} />
    </div>
  ),
} satisfies Meta<typeof Popover>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Open: Story = { args: { defaultOpen: true } };

export const Switch: Story = {
  tags: ['interaction', '!autodocs'],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Priya Raman' });
    await userEvent.click(trigger);
    await expect(canvas.getByRole('group', { name: 'Judge details' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('group', { name: 'Judge details' })).toBeNull();
    await expect(trigger).toHaveFocus();
  },
};

const INBOX_ROW_CLASS =
  'flex flex-col gap-1 px-4 py-3 border-t border-solid border-[var(--separator)] text-[var(--label)]';

const AnchoredInbox = () => {
  const anchorRef = React.useRef<HTMLButtonElement | null>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  return (
    <div style={{ minHeight: 320, display: 'flex', alignItems: 'flex-end' }}>
      <Button ref={anchorRef} variant="gray" onClick={() => setIsOpen(!isOpen)}>
        Priya Raman
      </Button>
      <Popover
        anchorRef={anchorRef}
        panelLabel="Inbox"
        width="wide"
        flush
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        <span className="px-4 py-3 text-headline">Inbox</span>
        <span className={INBOX_ROW_CLASS}>
          <span className="text-footnote text-[var(--label-secondary)]">
            HealthTech Traction 2027 · Nov 24 @ 9:41 AM ET
          </span>
          <span className="text-callout font-semibold">Online reviews close Monday</span>
        </span>
        <span className={INBOX_ROW_CLASS}>
          <span className="text-footnote text-[var(--label-secondary)]">
            MassChallenge · Nov 23 @ 4:30 PM ET
          </span>
          <span className="text-callout font-semibold">Accelerate maintenance</span>
        </span>
      </Popover>
    </div>
  );
};

export const AnchoredToAnElement: Story = {
  tags: ['interaction'],
  parameters: { docs: { story: { height: '360px' } } },
  render: () => <AnchoredInbox />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const anchor = canvas.getByRole('button', { name: 'Priya Raman' });
    await userEvent.click(anchor);
    const panel = page.getByRole('group', { name: 'Inbox' });
    await expect(panel).toBeVisible();
    await expect(panel).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(page.queryByRole('group', { name: 'Inbox' })).toBeNull();
    await expect(anchor).toHaveFocus();
  },
};
