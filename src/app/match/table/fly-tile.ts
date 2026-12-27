export function flyTile(tile: HTMLElement, origin: Element) {
  if (!tile.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const from = origin.getBoundingClientRect();
  const to = tile.getBoundingClientRect();
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  const arc = `translate(${x * 0.35}px, ${y * 0.35 - 50}px) scale(1.5) rotate(-40deg)`;

  tile.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(.5) rotate(-200deg)`, zIndex: 3 },
      { transform: arc, zIndex: 3, offset: 0.6 },
      { transform: 'translate(0, 6px) scale(1.08, .9)', zIndex: 3, offset: 0.85 },
      { transform: 'none', zIndex: 3 },
    ],
    { duration: 750, easing: 'cubic-bezier(.3, .7, .3, 1)' },
  );
}
