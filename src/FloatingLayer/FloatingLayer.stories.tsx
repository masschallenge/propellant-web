import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { FloatingLayer } from './FloatingLayer';
import { Button } from '../Button/Button';
import { Sheet } from '../Sheet/Sheet';

const RecordingBar = ({ onStop }: { onStop: () => void }) => {
  const [isPaused, setIsPaused] = React.useState(false);
  return (
    <div
      data-theme="dark"
      role="group"
      aria-label="Recording a problem report"
      className="absolute bottom-[var(--space-8)] left-1/2 -translate-x-1/2 flex items-center gap-[var(--space-3)] p-[var(--space-2)] pl-[var(--space-4)] rounded-[var(--corner-capsule)] bg-[var(--bg-elevated)] text-callout text-[var(--label)] shadow-[var(--shadow-sheet)] whitespace-nowrap"
    >
      <span role="status">{isPaused ? 'Paused' : 'Recording'}</span>
      <Button variant="gray" onClick={() => setIsPaused(!isPaused)}>
        {isPaused ? 'Resume' : 'Pause'}
      </Button>
      <Button variant="filled" onClick={onStop}>
        Stop and review
      </Button>
    </div>
  );
};

const RecordingOverSheet = () => {
  const [isRecording, setIsRecording] = React.useState(false);
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  return (
    <div className="flex gap-[var(--space-2)]">
      <Button variant="gray" onClick={() => setIsRecording(true)} disabled={isRecording}>
        Start recording
      </Button>
      <Button onClick={() => setIsSheetOpen(true)}>Open sheet</Button>
      {isRecording ? (
        <FloatingLayer>
          <RecordingBar onStop={() => setIsRecording(false)} />
        </FloatingLayer>
      ) : null}
      <Sheet
        open={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        title="Edit round dates"
        description="The recording bar stays usable while this sheet is open."
        footer={
          <>
            <Button variant="gray" onClick={() => setIsSheetOpen(false)}>
              Cancel
            </Button>
            <Button variant="filled" onClick={() => setIsSheetOpen(false)}>
              Save
            </Button>
          </>
        }
      />
    </div>
  );
};

const meta = {
  title: 'Components/Overlays/FloatingLayer',
  component: FloatingLayer,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: [
          'A layer on the body for a persistent control that must stay usable over every dialog, such as the bar that records a problem report. While a `Sheet` is open the rest of the page is inert and hidden from screen readers. A `FloatingLayer` is left out of that: people can press its controls and reach them with Tab, and a press on it is not an outside press, so the sheet stays open. The sheet keeps `aria-modal`, so VoiceOver and NVDA may still leave the layer out of browse mode while the sheet is open; Tab always reaches it.',
          '',
          'The layer covers the window above sheets, at `--layer-toast`, but only its direct children take presses, so place them with `absolute` or `fixed` positioning and do not wrap them in a full width box, which would catch presses meant for the scrim. Toasts use the same layer, so a toast region and a floating layer stack in page order. Give the control a role and an accessible name, such as `role="group"` with an `aria-label`. Keep it small and out of the way of the dialog, because it sits on top.',
          '',
          'Tab moves from the last control in an open `Sheet` or `AppShell` sidebar overlay on to the controls in each floating layer, and from the last of those back to the first control in the dialog. Shift Tab runs the other way. The `AppShell` sidebar overlay does not make the page inert, so there only Tab and Escape change. Keys pressed in a floating layer go to its own controls first, and Escape there leaves the dialog open. A `Menu` or `ComboBox` opened from the layer opens inside it, so it stays live and handles its own keys. Menus and popovers elsewhere still close when a floating control is pressed, as they do for any press outside them.',
          '',
          'If a floating control removes itself while it has focus, such as Stop, an open `Sheet` takes focus back on its panel.',
          '',
          'Use it only for controls that belong to the whole app and outlive any dialog. Anything that belongs to one task goes inside its `Sheet`.',
          '',
          "Import: `import { FloatingLayer } from '@masschallenge/propellant-web'`",
        ].join('\n'),
      },
      story: { height: '480px' },
    },
  },
} satisfies Meta<typeof FloatingLayer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OverASheet: Story = {
  name: 'Over a sheet',
  tags: ['interaction'],
  render: () => <RecordingOverSheet />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(document.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Start recording' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Open sheet' }));
    const dialog = await page.findByRole('dialog', { name: 'Edit round dates' });
    const bar = page.getByRole('group', { name: 'Recording a problem report' });
    await expect(bar).toBeVisible();

    await userEvent.click(within(bar).getByRole('button', { name: 'Pause' }));
    await expect(within(bar).getByRole('status')).toHaveTextContent('Paused');
    await expect(dialog).toBeInTheDocument();

    within(dialog).getByRole('button', { name: 'Save' }).focus();
    await userEvent.tab();
    await expect(within(bar).getByRole('button', { name: 'Resume' })).toHaveFocus();

    await userEvent.click(within(bar).getByRole('button', { name: 'Stop and review' }));
    await waitFor(() =>
      expect(page.queryByRole('group', { name: 'Recording a problem report' })).toBeNull(),
    );
    await waitFor(() => expect(dialog).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
  },
};
