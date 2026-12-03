export const LIVE_LAYER_ATTRIBUTE = 'data-propellant-live-layer';

export const isLiveLayer = (element: Element) => element.hasAttribute(LIVE_LAYER_ATTRIBUTE);

export const isInLiveLayer = (target: EventTarget | null) =>
  target instanceof Element && target.closest(`[${LIVE_LAYER_ATTRIBUTE}]`) !== null;

const openLiveLayers = () =>
  Array.from(document.body.children).filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement && isLiveLayer(element) && !element.hasAttribute('inert'),
  );

export const focusCycleWithLiveLayers = (
  containerTabbables: HTMLElement[],
  tabbablesIn: (root: HTMLElement) => HTMLElement[],
) => [...containerTabbables, ...openLiveLayers().flatMap(tabbablesIn)];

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
