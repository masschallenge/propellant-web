import { render, cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageHeader } from './PageHeader';

afterEach(cleanup);

describe('PageHeader', () => {
  it('sets the title as a large title in label color, never tinted or heavy', () => {
    render(<PageHeader title="Round 2 judging" />);
    const heading = screen.getByRole('heading', { level: 1, name: 'Round 2 judging' });
    expect(heading.className).toContain('text-large-title');
    expect(heading.className).toContain('text-[var(--label)]');
    expect(heading.className).not.toContain('--tint');
    expect(heading.className).not.toContain('font-black');
    expect(heading.className).not.toContain('uppercase');
  });

  it('shows the subtitle in secondary subheadline and actions on the trailing side', () => {
    render(
      <PageHeader
        title="Judges"
        subtitle="24 judges across 6 panels"
        actions={<button type="button">Invite judges</button>}
      />,
    );
    const subtitle = screen.getByText('24 judges across 6 panels');
    expect(subtitle.className).toContain('text-subheadline');
    expect(subtitle.className).toContain('text-[var(--label-secondary)]');
    const actions = screen.getByRole('button', { name: 'Invite judges' }).parentElement;
    expect(actions?.className).toContain('ml-auto');
  });

  it('centers the actions on the title block unless asked to align them to its end', () => {
    const { rerender } = render(
      <PageHeader title="Judges" actions={<button type="button">Invite judges</button>} />,
    );
    const actionsOf = () => screen.getByRole('button', { name: 'Invite judges' }).parentElement;
    expect(actionsOf()).toHaveClass('ml-auto', 'self-center');
    expect(actionsOf()).not.toHaveClass('self-end');
    rerender(
      <PageHeader
        title="Judges"
        actionsAlign="end"
        actions={<button type="button">Invite judges</button>}
      />,
    );
    expect(actionsOf()).toHaveClass('ml-auto', 'self-end');
    expect(actionsOf()).not.toHaveClass('self-center');
  });

  it('runs the back action', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<PageHeader title="Ada Lovelace" backLabel="All judges" onBack={onBack} />);
    await user.click(screen.getByRole('button', { name: 'All judges' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('draws a flat cover, a framed group without a ring, and a verified mark', () => {
    const { container } = render(
      <PageHeader title="Ada" banner="lime" framed avatarSrc="/ada.png" avatarAlt="Ada" verified />,
    );
    const header = container.querySelector('header') as HTMLElement;
    expect(header.className).toContain('bg-[var(--bg)]');
    expect(header.className).not.toContain('shadow');
    const cover = container.querySelector('[data-banner]') as HTMLElement;
    expect(cover.className).toContain('bg-[var(--brand-surface)]');
    expect(cover.className).not.toContain('gradient');
    expect(screen.getByRole('img', { name: 'Verified' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Ada' })).toHaveAttribute('src', '/ada.png');
  });

  it('adds a hairline under a divided bare header', () => {
    const { container } = render(<PageHeader title="Cohort" divided />);
    expect(container.querySelector('header')?.className).toContain(
      'border-b-[length:var(--hairline)]',
    );
  });

  it('leads the title with an optional element and leaves the default row unchanged', () => {
    const { container, rerender } = render(
      <PageHeader title="Setup" leading={<span data-testid="stage-tile" />} />,
    );
    const slot = container.querySelector('[data-page-header-leading]') as HTMLElement;
    expect(slot).toContainElement(screen.getByTestId('stage-tile'));
    const row = slot.parentElement as HTMLElement;
    expect(row.className).toContain('gap-4');
    expect(row.className).toContain('items-center');
    expect(slot.nextElementSibling).toContainElement(
      screen.getByRole('heading', { level: 1, name: 'Setup' }),
    );
    rerender(<PageHeader title="Setup" />);
    expect(container.querySelector('[data-page-header-leading]')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).parentElement?.className).toContain(
      'min-w-60',
    );
  });

  it('places a title accessory in a wrapping row beside the title, centred on it', () => {
    const { container } = render(
      <PageHeader
        title="Panel A"
        subtitle="Tue, Dec 8"
        titleAccessory={<span data-testid="live-chip">Live</span>}
      />,
    );
    const row = container.querySelector('[data-page-header-title-row]') as HTMLElement;
    const heading = screen.getByRole('heading', { level: 1, name: 'Panel A' });
    expect(row).toContainElement(heading);
    expect(row).toContainElement(screen.getByTestId('live-chip'));
    expect(heading.nextElementSibling).toBe(
      container.querySelector('[data-page-header-title-accessory]'),
    );
    expect(row).toHaveClass('flex', 'flex-wrap', 'items-center');
    expect(row).not.toHaveClass('justify-center');
    expect(row.nextElementSibling).toBe(screen.getByText('Tue, Dec 8'));
  });

  it('keeps the heading name free of the accessory', () => {
    render(<PageHeader title="Panel A" titleAccessory={<span>Live</span>} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Panel A');
  });

  it('centres the title row when the header is centered', () => {
    const { container } = render(
      <PageHeader title="Panel A" centered titleAccessory={<span>Live</span>} />,
    );
    expect(container.querySelector('[data-page-header-title-row]')).toHaveClass('justify-center');
  });

  it('keeps the heading directly in the title block when there is no accessory', () => {
    const { container } = render(<PageHeader title="Panel A" />);
    expect(container.querySelector('[data-page-header-title-row]')).toBeNull();
    expect(container.querySelector('[data-page-header-title-accessory]')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).parentElement?.className).toContain(
      'min-w-60',
    );
  });
});
