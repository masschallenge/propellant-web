export const LIVE_LAYER_ATTRIBUTE = 'data-propellant-live-layer';

const FOCUSABLE_SELECTOR =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const isTabbable = (element: HTMLElement) =>
  element.tabIndex >= 0 &&
  ((typeof element.checkVisibility === 'function'
    ? element.checkVisibility()
    : !element.closest('[hidden]')) ||
    element === document.activeElement);

export const tabbablesIn = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(isTabbable);

export const isLiveLayer = (element: Element) => element.hasAttribute(LIVE_LAYER_ATTRIBUTE);

export const isInLiveLayer = (target: EventTarget | null) =>
  target instanceof Element && target.closest(`[${LIVE_LAYER_ATTRIBUTE}]`) !== null;

const openLiveLayers = () =>
  Array.from(document.body.children).filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement && isLiveLayer(element) && !element.hasAttribute('inert'),
  );

export const focusCycleWithLiveLayers = (containerTabbables: HTMLElement[]) => [
  ...containerTabbables,
  ...openLiveLayers().flatMap(tabbablesIn),
];

export const trappedTabTarget = (
  container: HTMLElement,
  containerTabbables: HTMLElement[],
  cycle: HTMLElement[],
  isBackward: boolean,
): HTMLElement | null => {
  const active = document.activeElement;
  const edge = isBackward
    ? containerTabbables[0]
    : containerTabbables[containerTabbables.length - 1];
  const isAtEdge = !edge || active === edge || (isBackward && active === container);
  if (container.contains(active) && !isAtEdge) return null;
  const index = active instanceof HTMLElement ? cycle.indexOf(active) : -1;
  if (index === -1) return isBackward ? cycle[cycle.length - 1] : cycle[0];
  return cycle[(index + (isBackward ? cycle.length - 1 : 1)) % cycle.length];
};
