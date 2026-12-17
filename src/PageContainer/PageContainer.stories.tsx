import type { Meta, StoryObj } from '@storybook/react-vite';
import { PageContainer } from './PageContainer';
import { appearance, hide } from '../../.storybook/controls';

const Sample = () => (
  <div className="rounded-[var(--corner-md)] bg-[var(--bg)] p-6 text-[var(--label-secondary)]">
    <h2 className="m-0 text-lg font-bold text-[var(--label)]">Content column</h2>
    <p className="mt-2 text-sm">
      The container starts page content at the content edge, beside the sidebar, and caps its width.
      Extra space on a wide screen goes to the right.
    </p>
  </div>
);

const meta = {
  title: 'Components/Layout/PageContainer',
  component: PageContainer,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'Content column that starts at the content edge, beside the sidebar: 960px by default, the page width token (`--width-page`, 1280px) when wide, or full width. Children stack with a 24px gap. The side gutter comes from the surrounding shell (`--page-margin`), and any space beyond the cap stays on the right, so every page starts in the same place.',
          '',
          "Import: `import { PageContainer } from '@masschallenge/propellant-web'`",
        ].join('\n'),
      },
    },
  },
  args: {
    size: 'default',
    children: <Sample />,
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['default', 'wide', 'full'], ...appearance },
    as: hide,
    children: hide,
    className: hide,
  },
} satisfies Meta<typeof PageContainer>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Wide: Story = { args: { size: 'wide' } };

export const Full: Story = { args: { size: 'full' } };
