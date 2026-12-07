import { cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { FloatingLayer } from './FloatingLayer';

afterEach(cleanup);

describe('FloatingLayer', () => {
  it('portals its content to a live layer of its own on the body', () => {
    const { container } = render(
      <FloatingLayer>
        <div role="group" aria-label="Recording a problem report">
          <button type="button">Stop and review</button>
        </div>
      </FloatingLayer>,
    );
    const group = screen.getByRole('group', { name: 'Recording a problem report' });
    const layer = group.parentElement as HTMLElement;
    expect(container).not.toContainElement(group);
    expect(layer.parentElement).toBe(document.body);
    expect(layer).toHaveAttribute('data-propellant-live-layer');
    expect(layer).toHaveAttribute('data-propellant');
    expect(layer).toHaveAttribute('data-propellant-layer-host');
  });

  it('sits above sheets without catching presses outside its content', () => {
    render(
      <FloatingLayer>
        <button type="button">Pause</button>
      </FloatingLayer>,
    );
    const layerClasses = (
      screen.getByRole('button', { name: 'Pause' }).parentElement as HTMLElement
    ).className.split(' ');
    expect(layerClasses).toEqual(
      expect.arrayContaining([
        'fixed',
        'inset-0',
        'z-[var(--layer-toast)]',
        'pointer-events-none',
        '[&>*]:pointer-events-auto',
      ]),
    );
  });

  it('passes attributes and classes through to the layer', () => {
    render(
      <FloatingLayer data-theme="dark" className="font-body">
        <button type="button">Pause</button>
      </FloatingLayer>,
    );
    const layer = screen.getByRole('button', { name: 'Pause' }).parentElement as HTMLElement;
    expect(layer).toHaveAttribute('data-theme', 'dark');
    expect(layer.className.split(' ')).toContain('font-body');
  });

  it('renders nothing on the server', () => {
    expect(
      renderToString(
        <FloatingLayer>
          <button type="button">Pause</button>
        </FloatingLayer>,
      ),
    ).toBe('');
  });
});
