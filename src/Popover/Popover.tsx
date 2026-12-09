import * as React from 'react';
import type { ReactNode, RefObject } from 'react';
import { Button } from '../Button/Button';
import type { ButtonSize, ButtonVariant } from '../Button/Button';
import { AnchoredLayer } from '../internal/anchoredLayer';

const EDGE_GAP = 16;
const TRIGGER_GAP = 4;
const ASSUMED_PANEL_HEIGHT = 280;
const FLIP_THRESHOLD = 220;

export type PopoverWidth = 'regular' | 'wide';

interface PopoverSharedProps {
  panelLabel: string;
  align?: 'start' | 'end';
  width?: PopoverWidth;
  flush?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  className?: string;
  children?: ReactNode;
}

export interface PopoverTriggerProps extends PopoverSharedProps {
  label: ReactNode;
  iconTrailing?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  inline?: boolean;
  truncateLabel?: boolean;
  anchorRef?: never;
}

export interface PopoverAnchoredProps extends PopoverSharedProps {
  anchorRef: RefObject<HTMLElement | null>;
  label?: never;
  iconTrailing?: never;
  variant?: never;
  size?: never;
  inline?: never;
  truncateLabel?: never;
}

export type PopoverProps = PopoverTriggerProps | PopoverAnchoredProps;

interface PanelPlacement {
  maxWidth: number;
  maxHeight: number;
  left: number;
  top: number;
}

const joinClasses = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

const PANEL_WIDTHS: Record<PopoverWidth, string> = {
  regular: 'w-[min(20rem,calc(100vw-2rem))]',
  wide: 'w-[min(26rem,calc(100vw-2rem))]',
};

const panelClasses = (width: PopoverWidth, flush: boolean) =>
  joinClasses(
    'flex flex-col overflow-y-auto text-callout text-[var(--label)]',
    !flush && 'gap-2 p-4',
    PANEL_WIDTHS[width],
    'rounded-[var(--corner-lg)] bg-[var(--bg-elevated)] shadow-[var(--shadow-float)]',
    'focus-visible:outline-none',
  );

const placePanel = (
  anchorRect: DOMRect,
  panel: HTMLElement | null,
  align: 'start' | 'end',
): PanelPlacement => {
  const availableWidth =
    align === 'end' ? anchorRect.right - EDGE_GAP : window.innerWidth - anchorRect.left - EDGE_GAP;
  const panelHeight = panel?.offsetHeight || ASSUMED_PANEL_HEIGHT;
  const panelWidth = panel?.offsetWidth || 0;
  const roomBelow = window.innerHeight - anchorRect.bottom - EDGE_GAP;
  const roomAbove = anchorRect.top - EDGE_GAP;
  const shouldFlip = roomBelow < Math.min(panelHeight, FLIP_THRESHOLD) && roomAbove > roomBelow;
  const alignedLeft = align === 'end' ? anchorRect.right - panelWidth : anchorRect.left;
  const left = Math.max(EDGE_GAP, Math.min(alignedLeft, window.innerWidth - panelWidth - EDGE_GAP));
  const top = shouldFlip
    ? Math.max(EDGE_GAP, anchorRect.top - TRIGGER_GAP - panelHeight)
    : anchorRect.bottom + TRIGGER_GAP;
  return {
    maxWidth: Math.max(0, Math.floor(availableWidth)),
    maxHeight: Math.max(0, Math.floor(shouldFlip ? roomAbove : roomBelow)),
    left: Math.round(left),
    top: Math.round(top),
  };
};

export const Popover = ({
  label,
  panelLabel,
  iconTrailing,
  variant = 'plain',
  size = 'md',
  inline = variant === 'plain',
  truncateLabel = false,
  align = 'start',
  width = 'regular',
  flush = false,
  defaultOpen = false,
  open,
  onOpenChange,
  anchorRef,
  className,
  children,
}: PopoverProps) => {
  const panelId = React.useId();
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = open ?? uncontrolledOpen;
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const [placement, setPlacement] = React.useState<PanelPlacement | null>(null);
  const isAnchored = anchorRef !== undefined;
  const isPlaced = placement !== null;

  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (open === undefined) setUncontrolledOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [open, onOpenChange],
  );

  const anchorElement = React.useCallback(
    (): HTMLElement | null => (isAnchored ? anchorRef.current : wrapperRef.current),
    [isAnchored, anchorRef],
  );

  React.useLayoutEffect(() => {
    if (!isOpen) return;
    const measure = () => {
      const anchor = anchorElement();
      if (!anchor) return;
      setPlacement(placePanel(anchor.getBoundingClientRect(), panelRef.current, align));
    };
    measure();
    const frame = requestAnimationFrame(measure);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (panelRef.current) observer?.observe(panelRef.current);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [isOpen, align, anchorElement]);

  React.useEffect(() => {
    if (isOpen && isAnchored && isPlaced) panelRef.current?.focus();
  }, [isOpen, isAnchored, isPlaced]);

  React.useEffect(() => {
    if (!isOpen) return;
    const returnFocus = () => {
      if (isAnchored) anchorRef.current?.focus();
      else wrapperRef.current?.querySelector('button')?.focus();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setOpen(false);
      returnFocus();
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      const isInsideAnchor = anchorElement()?.contains(target);
      const isInsidePanel = panelRef.current?.contains(target);
      if (!isInsideAnchor && !isInsidePanel) setOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [isOpen, isAnchored, anchorRef, anchorElement, setOpen]);

  const panel = isOpen ? (
    <div
      ref={panelRef}
      id={panelId}
      role="group"
      aria-label={panelLabel}
      tabIndex={isAnchored ? -1 : undefined}
      data-propellant-layer-host=""
      style={{
        position: 'fixed',
        zIndex: 'var(--layer-overlay)',
        left: `${placement ? placement.left : -9999}px`,
        top: `${placement ? placement.top : 0}px`,
        maxWidth: placement ? `${placement.maxWidth}px` : undefined,
        maxHeight: placement ? `${placement.maxHeight}px` : undefined,
        visibility: placement ? 'visible' : 'hidden',
      }}
      className={joinClasses(panelClasses(width, flush), isAnchored && className)}
    >
      {children}
    </div>
  ) : null;

  if (isAnchored) return panel ? <AnchoredLayer>{panel}</AnchoredLayer> : null;

  return (
    <div
      ref={wrapperRef}
      className={joinClasses(
        'relative inline-flex min-w-0',
        truncateLabel && 'max-w-full',
        className,
      )}
    >
      <Button
        type="button"
        variant={variant}
        size={size}
        inline={inline}
        iconTrailing={iconTrailing}
        truncate={truncateLabel}
        title={truncateLabel && typeof label === 'string' ? label : undefined}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => setOpen(!isOpen)}
      >
        {label}
      </Button>
      {panel}
    </div>
  );
};
