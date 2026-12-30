const SHADE_WIDTH = 16;

/** Un échantillon des couleurs de la carte. Le texte à côté dit leur sens. */
export function ColorSample({ fills }: { fills: (string | undefined)[] }) {
  const width = fills.length * SHADE_WIDTH;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} 16`}
      width={width}
      height={16}
      className="shrink-0 rounded-sm ring-1 ring-foreground/25"
    >
      {fills.map((fill, index) => (
        <rect
          key={fill}
          x={index * SHADE_WIDTH}
          width={SHADE_WIDTH}
          height={16}
          className={fill}
        />
      ))}
    </svg>
  );
}
