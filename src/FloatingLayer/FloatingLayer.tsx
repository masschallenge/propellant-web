import * as React from 'react';
import { createPortal } from 'react-dom';
import { LIVE_LAYER_ATTRIBUTE } from '../internal/liveLayer';

export type FloatingLayerProps = React.ComponentPropsWithoutRef<'div'>;

const joinClasses = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

const subscribeToNothing = () => () => {};
const isInBrowser = () => true;
const isOnServer = () => false;

export const FloatingLayer = ({ className, children, ...rest }: FloatingLayerProps) => {
  const canPortal = React.useSyncExternalStore(subscribeToNothing, isInBrowser, isOnServer);
  if (!canPortal) return null;
  return createPortal(
    <div
      {...rest}
      {...{ [LIVE_LAYER_ATTRIBUTE]: '' }}
      data-propellant
      data-propellant-layer-host=""
      className={joinClasses(
        'fixed inset-0 z-[var(--layer-toast)] pointer-events-none [&>*]:pointer-events-auto',
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  );
};
