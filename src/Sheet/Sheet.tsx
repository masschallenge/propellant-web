import * as React from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from '../IconButton/IconButton';
import { useAppShell } from '../AppShell/AppShell';
import type { AppShellContextValue } from '../AppShell/AppShell';
import { imageFitClass } from '../internal/imageFit';
import {
  focusCycleWithLiveLayers,
  isInLiveLayer,
  isLiveLayer,
  tabbablesIn,
  trappedTabTarget,
} from '../internal/liveLayer';

interface OpenSheet {
  panelRef: React.RefObject<HTMLDivElement | null>;
  isModal: boolean;
}

const openSheetStack: OpenSheet[] = [];

const isFocusLost = () => !document.activeElement || document.activeElement === document.body;

export type SheetTone = 'neutral' | 'info' | 'success' | 'warning' | 'critical';
export type SheetSize = 'sm' | 'md' | 'md-wide' | 'lg' | 'xl' | 'full';
export type SheetLayout = 'stacked' | 'horizontal' | 'split' | 'sectioned';
export type SheetPlacement = 'center' | 'side' | 'content';
export type SheetTopOffset = 'sm' | 'md' | 'md-lg' | 'lg' | 'xl' | '2xl';
export type SheetCloseButton = 'gray' | 'plain' | 'plain-sm';
export type SheetHeader = 'default' | 'divided';
export type SheetDescriptionPlacement = 'header' | 'body';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  descriptionPlacement?: SheetDescriptionPlacement;
  tone?: SheetTone;
  icon?: ReactNode;
  hideIcon?: boolean;
  avatar?: string;
  layout?: SheetLayout;
  media?: ReactNode;
  footer?: ReactNode;
  footerLayout?: 'row' | 'wide';
  footerDivider?: boolean;
  role?: 'dialog' | 'alertdialog';
  size?: SheetSize;
  placement?: SheetPlacement;
  topOffset?: SheetTopOffset;
  closeButton?: SheetCloseButton;
  header?: SheetHeader;
  inline?: boolean;
  className?: string;
  children?: ReactNode;
}

const SKIPPED_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK']);

const joinClasses = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

const TONE_COLOR: Record<SheetTone, string> = {
  neutral: 'text-[var(--label-secondary)]',
  info: 'text-[var(--tint)]',
  success: 'text-[var(--success)]',
  warning: 'text-[var(--warning)]',
  critical: 'text-[var(--critical)]',
};

const TONE_GLYPH: Record<SheetTone, string> = {
  neutral: 'M12 16v-5M12 8h.01',
  info: 'M12 16v-5M12 8h.01',
  success: 'M8 12.5l2.5 2.5L16 9.5',
  warning: 'M12 8v5M12 16h.01',
  critical: 'M12 8v5M12 16h.01',
};

const WIDTH: Record<SheetSize, string> = {
  sm: 'max-w-[400px]',
  md: 'max-w-[520px]',
  'md-wide': 'max-w-[540px]',
  lg: 'max-w-[640px]',
  xl: 'max-w-[1152px]',
  full: 'max-w-none h-full',
};

const SIDE_WIDTH: Record<SheetSize, string> = {
  sm: 'sm:max-w-[400px]',
  md: 'sm:max-w-[520px]',
  'md-wide': 'sm:max-w-[540px]',
  lg: 'sm:max-w-[640px]',
  xl: 'sm:max-w-[1152px]',
  full: 'max-w-none',
};

const TOP_OFFSET: Record<SheetTopOffset, string> = {
  sm: 'lg:pt-[var(--sheet-offset-sm)]',
  md: 'lg:pt-[var(--sheet-offset-md)]',
  'md-lg': 'lg:pt-[var(--sheet-offset-md-lg)]',
  lg: 'lg:pt-[var(--sheet-offset-lg)]',
  xl: 'lg:pt-[var(--sheet-offset-xl)]',
  '2xl': 'lg:pt-[var(--sheet-offset-2xl)]',
};

type ShellSidebar = 'pinned' | 'rail' | 'none';

const shellSidebarOf = (shell: AppShellContextValue): ShellSidebar => {
  if (!shell.hasSidebar) return 'none';
  if (shell.isRail) return 'rail';
  return shell.isCollapsed ? 'none' : 'pinned';
};

const SHELL_WIDTH_PROPERTIES = ['--sidebar-width', '--sidebar-rail-width'] as const;

const copyShellWidths = (shellElement: HTMLElement, overlay: HTMLElement) => {
  const shellStyle = getComputedStyle(shellElement);
  for (const property of SHELL_WIDTH_PROPERTIES) {
    const width = shellStyle.getPropertyValue(property).trim();
    if (width) overlay.style.setProperty(property, width);
  }
};

const CONTENT_INSET: Record<ShellSidebar, string | false> = {
  pinned: 'lg:pl-[calc(var(--sidebar-width)+var(--space-6))]',
  rail: 'lg:pl-[calc(var(--sidebar-rail-width)+var(--space-6))]',
  none: false,
};

const CloseGlyph = ({ strokeWidth, className }: { strokeWidth: string; className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M17 7 7 17M7 7l10 10" />
  </svg>
);

interface CloseButtonLook {
  variant: 'gray' | 'plain';
  size: 'sm' | 'md';
  glyph: ReactNode;
}

const QUIET_CLOSE_BUTTON: CloseButtonLook = {
  variant: 'plain',
  size: 'md',
  glyph: <CloseGlyph strokeWidth="2.2" />,
};

const CLOSE_BUTTON: Record<SheetCloseButton, CloseButtonLook> = {
  gray: { variant: 'gray', size: 'sm', glyph: <CloseGlyph strokeWidth="2.2" /> },
  plain: {
    variant: 'plain',
    size: 'sm',
    glyph: (
      <span className="flex w-6 h-6 text-[var(--label)]">
        <CloseGlyph strokeWidth="1.5" className="w-full h-full" />
      </span>
    ),
  },
  'plain-sm': {
    variant: 'plain',
    size: 'sm',
    glyph: (
      <span className="flex w-[var(--icon-sm)] h-[var(--icon-sm)] text-[var(--label)]">
        <CloseGlyph strokeWidth="2.2" className="w-full h-full" />
      </span>
    ),
  },
};

const PANEL_EDGE = { padding: 'p-6', headerBleed: '-mx-6 -mt-6 px-6' } as const;

const SECTION_SEPARATOR = 'border-solid border-[var(--separator)]';

const HEADING_TYPE: Record<SheetHeader, { wrapper: string; title: string; description: string }> = {
  default: {
    wrapper: 'flex flex-col gap-1 min-w-0',
    title: 'text-title2',
    description: 'text-callout',
  },
  divided: {
    wrapper: 'flex-1 flex flex-col min-w-0',
    title: 'text-title3',
    description: 'text-subheadline',
  },
};

const FOOTER_LAYOUT = {
  row: 'flex flex-col-reverse gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:[&>*]:w-auto',
  wide: 'flex flex-col-reverse gap-2 [&>*]:w-full',
};

const FOOTER_ROW_WIDE_GAP = 'sm:gap-3';

const STACKED_SECTION = {
  header:
    'shrink-0 flex items-start gap-3 pt-[calc(var(--space-4)+var(--space-0-5))] pr-[var(--space-5)] pl-[var(--space-6)]',
  headingColumn: 'flex-1 min-w-0 min-h-[var(--control-md)] flex flex-col justify-center gap-3',
  body: 'px-[var(--space-6)] pt-[var(--space-3)]',
  footer: 'shrink-0 px-[var(--space-6)] pt-[var(--space-4)] pb-[var(--space-5)]',
  footerRule: 'border-t-[length:var(--hairline)]',
  closingEdge: 'pb-[var(--space-6)]',
  headerEdge: 'pb-[var(--space-1-5)]',
  bodyEdge: 'pb-[var(--space-2)]',
} as const;

export const Sheet = ({
  open,
  onClose,
  title,
  eyebrow,
  description,
  descriptionPlacement = 'header',
  tone = 'info',
  icon,
  hideIcon = false,
  avatar,
  layout = 'stacked',
  media,
  footer,
  footerLayout = 'row',
  footerDivider = true,
  size = 'md',
  placement = 'center',
  topOffset = 'sm',
  closeButton,
  header = 'default',
  role = 'dialog',
  inline = false,
  className,
  children,
}: SheetProps) => {
  const sheetId = React.useId();
  const panelRef = React.useRef<HTMLDivElement>(null);
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = React.useRef<Element | null>(null);
  const latestOnCloseRef = React.useRef(onClose);
  const shell = useAppShell();

  React.useEffect(() => {
    latestOnCloseRef.current = onClose;
  });

  const shellElement = shell?.shellElement;
  const isContentInShell = placement === 'content' && Boolean(shell);
  React.useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!open || !isContentInShell || !shellElement || !overlay) return;
    copyShellWidths(shellElement, overlay);
  }, [open, isContentInShell, shellElement]);

  React.useEffect(() => {
    if (!open) return;
    previouslyFocusedRef.current = document.activeElement;
    panelRef.current?.focus();
    const inertedElements: HTMLElement[] = [];
    const overlay = overlayRef.current;
    if (!inline && overlay && overlay.parentNode === document.body) {
      for (const sibling of Array.from(document.body.children)) {
        if (!(sibling instanceof HTMLElement)) continue;
        if (sibling === overlay || SKIPPED_TAGS.has(sibling.tagName)) continue;
        if (sibling.hasAttribute('inert') || isLiveLayer(sibling)) continue;
        sibling.setAttribute('inert', '');
        sibling.setAttribute('aria-hidden', 'true');
        inertedElements.push(sibling);
      }
    }
    const stackEntry: OpenSheet = { panelRef, isModal: !inline };
    openSheetStack.push(stackEntry);
    const isTopSheet = () => openSheetStack[openSheetStack.length - 1] === stackEntry;
    const moveTab = (event: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel) return;
      const panelTabbables = tabbablesIn(panel);
      const cycle = focusCycleWithLiveLayers(panelTabbables);
      if (!cycle.length) {
        event.preventDefault();
        return;
      }
      const target = trappedTabTarget(panel, panelTabbables, cycle, event.shiftKey);
      if (!target) return;
      event.preventDefault();
      target.focus();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopSheet() || isInLiveLayer(event.target)) return;
      if (event.key === 'Escape') {
        if (event.defaultPrevented) return;
        event.stopPropagation();
        latestOnCloseRef.current();
        return;
      }
      if (event.key === 'Tab') moveTab(event);
    };
    const handleLiveLayerKeyDown = (event: KeyboardEvent) => {
      if (!isTopSheet() || !isInLiveLayer(event.target)) return;
      if (event.key === 'Tab' && !event.defaultPrevented) moveTab(event);
    };
    const returnLostFocus = () => {
      if (isTopSheet() && isFocusLost()) panelRef.current?.focus();
    };
    const handleFocusOut = (event: FocusEvent) => {
      if (!event.relatedTarget) queueMicrotask(returnLostFocus);
    };
    const focusWatcher = inline ? null : new MutationObserver(returnLostFocus);
    focusWatcher?.observe(document.body, { childList: true, subtree: true });
    if (!inline) document.addEventListener('focusout', handleFocusOut);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('keydown', handleLiveLayerKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('keydown', handleLiveLayerKeyDown);
      document.removeEventListener('focusout', handleFocusOut);
      focusWatcher?.disconnect();
      openSheetStack.splice(openSheetStack.indexOf(stackEntry), 1);
      for (const element of inertedElements) {
        element.removeAttribute('inert');
        element.removeAttribute('aria-hidden');
      }
      const previouslyFocused = previouslyFocusedRef.current;
      if (
        previouslyFocused instanceof HTMLElement &&
        previouslyFocused !== document.body &&
        previouslyFocused.isConnected
      ) {
        previouslyFocused.focus();
        return;
      }
      if (!isFocusLost()) return;
      const modalBeneath = openSheetStack.findLast((openSheet) => openSheet.isModal);
      modalBeneath?.panelRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  const titleId = `${sheetId}-title`;
  const descriptionId = `${sheetId}-desc`;

  const lead = avatar ? (
    <img
      className={`flex-none w-10 h-10 rounded-full ${imageFitClass()} bg-[var(--bg-secondary)]`}
      src={avatar}
      alt=""
    />
  ) : !hideIcon ? (
    <span
      className={joinClasses(
        'flex-none flex [&>svg]:w-[var(--icon-xl)] [&>svg]:h-[var(--icon-xl)] [&>svg]:block',
        TONE_COLOR[tone],
      )}
      data-tone={tone}
      aria-hidden="true"
    >
      {icon || (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d={TONE_GLYPH[tone]} />
        </svg>
      )}
    </span>
  ) : null;

  const isSectioned = layout === 'sectioned';
  const isDescriptionInBody = Boolean(description) && descriptionPlacement === 'body';
  const isDividedHeader = header === 'divided' && layout === 'stacked';
  const isStackedDefault = layout === 'stacked' && !isDividedHeader;

  const closeLook = closeButton
    ? CLOSE_BUTTON[closeButton]
    : isStackedDefault
      ? QUIET_CLOSE_BUTTON
      : CLOSE_BUTTON.gray;

  const closeButtonNode = (
    <IconButton
      variant={closeLook.variant}
      size={closeLook.size}
      aria-label="Close"
      onClick={onClose}
    >
      {closeLook.glyph}
    </IconButton>
  );

  const hasFloatingClose = !isDividedHeader && !isSectioned && !isStackedDefault;

  const closeControl = hasFloatingClose ? (
    <span className="absolute top-4 right-4 z-[2] flex">{closeButtonNode}</span>
  ) : null;

  const headingType = HEADING_TYPE[isDividedHeader || isSectioned ? 'divided' : 'default'];

  const heading = (
    <div className={joinClasses(headingType.wrapper, hasFloatingClose && 'pr-10')}>
      {eyebrow ? (
        <span className="text-subheadline text-[var(--label-secondary)]">{eyebrow}</span>
      ) : null}
      {title ? (
        <h2
          id={titleId}
          className={joinClasses(
            'm-0 text-[var(--label)] [overflow-wrap:anywhere]',
            headingType.title,
          )}
        >
          {title}
        </h2>
      ) : null}
      {description && !isDescriptionInBody ? (
        <p
          id={descriptionId}
          className={joinClasses(
            'm-0 text-[var(--label-secondary)] [overflow-wrap:anywhere]',
            headingType.description,
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );

  const dividedHeading = (
    <div
      className={joinClasses(
        'shrink-0 flex items-center gap-3 py-5 border-b border-solid border-[var(--separator)]',
        PANEL_EDGE.headerBleed,
      )}
    >
      {lead}
      {heading}
      <span className="flex-none flex">{closeButtonNode}</span>
    </div>
  );

  const shownPlacement = placement === 'content' && !shell ? 'center' : placement;
  const isSide = shownPlacement === 'side';
  const isContent = shownPlacement === 'content';
  const scrollsBody = (layout === 'stacked' || isSectioned) && (size !== 'full' || isSide);

  const footerNode = footer ? (
    <div
      className={joinClasses(
        FOOTER_LAYOUT[footerLayout],
        footerLayout === 'row' && !isStackedDefault && FOOTER_ROW_WIDE_GAP,
        isStackedDefault &&
          joinClasses(
            STACKED_SECTION.footer,
            footerDivider && joinClasses(STACKED_SECTION.footerRule, SECTION_SEPARATOR),
          ),
        scrollsBody && 'shrink-0',
      )}
    >
      {footer}
    </div>
  ) : null;

  const bodyContent = isDescriptionInBody ? (
    <>
      <p id={descriptionId} className="m-0 text-body text-[var(--label)] [overflow-wrap:anywhere]">
        {description}
      </p>
      {children}
    </>
  ) : (
    children
  );

  const body = bodyContent ? (
    <div
      className={joinClasses(
        'text-callout text-[var(--label)]',
        isDescriptionInBody && 'flex flex-col gap-[var(--space-4)]',
        size === 'full' && !isSide && 'flex-1 min-h-0 flex flex-col',
        scrollsBody && 'min-h-0 overflow-y-auto',
        scrollsBody && !isStackedDefault && '-m-1 p-1',
        isStackedDefault &&
          joinClasses(
            STACKED_SECTION.body,
            footer ? STACKED_SECTION.bodyEdge : STACKED_SECTION.closingEdge,
          ),
        isSide && 'flex-1',
      )}
    >
      {bodyContent}
    </div>
  ) : null;

  const stackedHeader = (
    <div
      className={joinClasses(
        STACKED_SECTION.header,
        bodyContent || footer ? STACKED_SECTION.headerEdge : STACKED_SECTION.closingEdge,
      )}
    >
      <div className={STACKED_SECTION.headingColumn}>
        {lead}
        {heading}
      </div>
      <span className="flex-none flex">{closeButtonNode}</span>
    </div>
  );

  const content = isSectioned ? (
    <>
      <div
        className={joinClasses(
          'shrink-0 flex items-center gap-3 py-[var(--space-5)] px-[var(--space-6)] border-b-[length:var(--hairline)]',
          SECTION_SEPARATOR,
        )}
      >
        {heading}
        <span className="flex-none flex">{closeButtonNode}</span>
      </div>
      {bodyContent ? (
        <div
          className={joinClasses(
            'flex-1 min-h-0 overflow-y-auto py-[var(--space-5)] px-[var(--space-6)] bg-[var(--bg-grouped)] text-callout text-[var(--label)]',
            isDescriptionInBody && 'flex flex-col gap-[var(--space-4)]',
          )}
        >
          {bodyContent}
        </div>
      ) : null}
      {footer ? (
        <div
          className={joinClasses(
            'shrink-0 py-[var(--space-4)] px-[var(--space-6)] bg-[var(--bg-elevated)] border-t-[length:var(--hairline)]',
            SECTION_SEPARATOR,
            FOOTER_LAYOUT[footerLayout],
            footerLayout === 'row' && FOOTER_ROW_WIDE_GAP,
          )}
        >
          {footer}
        </div>
      ) : null}
    </>
  ) : layout === 'horizontal' ? (
    <div className="flex items-start gap-4">
      {lead}
      <div className="flex-1 min-w-0 flex flex-col gap-4">
        {heading}
        {body}
        {footerNode}
      </div>
    </div>
  ) : layout === 'split' ? (
    <div className="flex items-stretch gap-4">
      <div className="flex-none w-45 rounded-[var(--corner-lg)] overflow-hidden bg-[var(--bg-secondary)] flex items-center justify-center">
        {media}
      </div>
      <div className="flex-1 min-w-0 flex flex-col gap-4">
        {heading}
        {body}
        {footerNode}
      </div>
    </div>
  ) : (
    <>
      {isDividedHeader ? dividedHeading : stackedHeader}
      {body}
      {footerNode}
    </>
  );

  const sheet = (
    <div
      ref={overlayRef}
      data-propellant
      className={joinClasses(
        inline
          ? 'absolute inset-0 rounded-[var(--corner-lg)]'
          : 'fixed inset-0 z-[var(--layer-overlay)]',
        isSide
          ? 'flex items-stretch justify-end overflow-hidden bg-[var(--scrim)]'
          : 'flex items-center justify-center p-4 sm:p-6 bg-[var(--scrim)]',
        isContent &&
          shell &&
          joinClasses(
            'lg:items-start',
            TOP_OFFSET[topOffset],
            CONTENT_INSET[shellSidebarOf(shell)],
          ),
      )}
      onMouseDown={(event: React.MouseEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        data-placement={shownPlacement}
        className={joinClasses(
          'relative w-full flex flex-col outline-none bg-[var(--bg-elevated)] shadow-[var(--shadow-sheet)]',
          isSectioned && 'overflow-hidden',
          hasFloatingClose || isDividedHeader ? joinClasses('gap-5', PANEL_EDGE.padding) : false,
          isSide
            ? joinClasses('h-full max-w-none', SIDE_WIDTH[size])
            : joinClasses('rounded-[var(--corner-xl)]', WIDTH[size]),
          scrollsBody && !inline && !isSide && 'max-h-full',
          className,
        )}
      >
        {closeControl}
        {content}
      </div>
    </div>
  );
  return inline ? sheet : createPortal(sheet, document.body);
};
