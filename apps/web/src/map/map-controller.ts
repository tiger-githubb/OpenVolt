import {
  clamp,
  fitBounds,
  interpolateView,
  LOME_BOUNDS,
  type MapBounds,
  type MapPoint,
  type MapView,
  TOGO_BOUNDS,
  zoomAround,
} from "./view";

const MAXIMUM_SCALE = 60;
const BUTTON_ZOOM_FACTOR = 1.8;
const KEYBOARD_STEP_PIXELS = 80;
const ANIMATION_MILLISECONDS = 300;
const WHEEL_ZOOM_SPEED = 0.0018;
/** Pincer un pavé tactile envoie de très petits pas. */
const TRACKPAD_PINCH_ZOOM_SPEED = 0.01;
const WHEEL_LINE_PIXELS = 16;
/** Même sur un écran minuscule, il reste de quoi calculer un zoom. */
const SMALLEST_AREA_PIXELS = 80;

/** Un doigt posé tremble un peu : en dessous, c'est un appui, pas un geste. */
const TAP_TOLERANCE_PIXELS = 8;

/** Où dessiner : la position à l'écran de l'origine de la carte, et l'échelle. */
export type MapPlacement = MapPoint & { scale: number };

type MapControllerOptions = {
  /** Reçoit les gestes et couvre tout l'écran. */
  surface: SVGSVGElement;
  /** La partie de la carte que le panneau ne cache pas. */
  freeArea: HTMLElement;
  /** L'endroit montré à l'ouverture. */
  start: MapBounds;
  onMove: (placement: MapPlacement) => void;
  /** Prévient quand on passe de Lomé au pays, ou l'inverse. */
  onOverviewChange: (isOverview: boolean) => void;
  /** Reçoit le dessin touché, quand la carte n'a pas été déplacée. */
  onTap: (target: Element) => void;
};

export type MapController = ReturnType<typeof createMapController>;

/**
 * Déplace et zoome la carte. Il vit hors de React : un geste ne modifie que la
 * position des dessins, sans recalculer les composants à chaque image.
 */
export function createMapController(options: MapControllerOptions) {
  const { surface, freeArea, start, onMove, onOverviewChange, onTap } = options;
  const listeners = new AbortController();
  const pointers = new Map<number, MapPoint>();
  let area = measureArea();
  let view = fitBounds(start, area);
  /** La vue où mène l'animation en cours : deux appuis rapides s'additionnent. */
  let target = view;
  let destination: MapBounds | undefined = start;
  let tap: (MapPoint & { target: Element }) | undefined;
  let isOverview = false;
  let animationFrame = 0;

  function measureArea() {
    const surfaceBox = surface.getBoundingClientRect();
    const box = freeArea.getBoundingClientRect();
    return {
      width: Math.max(SMALLEST_AREA_PIXELS, box.width),
      height: Math.max(SMALLEST_AREA_PIXELS, box.height),
      center: {
        x: box.left - surfaceBox.left + box.width / 2,
        y: box.top - surfaceBox.top + box.height / 2,
      },
    };
  }

  function limitView(next: MapView): MapView {
    const minimumScale = fitBounds(TOGO_BOUNDS, area).scale;
    return {
      x: clamp(next.x, TOGO_BOUNDS.left, TOGO_BOUNDS.right),
      y: clamp(next.y, TOGO_BOUNDS.top, TOGO_BOUNDS.bottom),
      scale: clamp(next.scale, minimumScale, MAXIMUM_SCALE),
    };
  }

  function show(next: MapView) {
    view = limitView(next);
    onMove({
      x: area.center.x - view.x * view.scale,
      y: area.center.y - view.y * view.scale,
      scale: view.scale,
    });

    const middleScale = Math.sqrt(
      fitBounds(LOME_BOUNDS, area).scale * fitBounds(TOGO_BOUNDS, area).scale,
    );
    if (view.scale < middleScale !== isOverview) {
      isOverview = !isOverview;
      onOverviewChange(isOverview);
    }
  }

  function animateTo(next: MapView) {
    target = limitView(next);
    cancelAnimationFrame(animationFrame);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(target);
      return;
    }
    const from = view;
    const to = target;
    const startedAt = performance.now();
    const step = (now: number) => {
      const elapsed = clamp((now - startedAt) / ANIMATION_MILLISECONDS, 0, 1);
      show(interpolateView(from, to, 1 - (1 - elapsed) ** 3));
      if (elapsed < 1) {
        animationFrame = requestAnimationFrame(step);
      }
    };
    animationFrame = requestAnimationFrame(step);
  }

  function moveByHand(next: MapView) {
    cancelAnimationFrame(animationFrame);
    destination = undefined;
    show(next);
    target = view;
  }

  function limitScale(scale: number) {
    return limitView({ ...view, scale }).scale;
  }

  function goTo(bounds: MapBounds) {
    destination = bounds;
    animateTo(fitBounds(bounds, area));
  }

  function zoomBy(factor: number) {
    destination = undefined;
    animateTo({ ...target, scale: target.scale * factor });
  }

  function panBy(horizontal: number, vertical: number) {
    destination = undefined;
    animateTo({
      ...target,
      x: target.x + (horizontal * KEYBOARD_STEP_PIXELS) / target.scale,
      y: target.y + (vertical * KEYBOARD_STEP_PIXELS) / target.scale,
    });
  }

  /** La distance entre le centre de la partie libre et un point de l'écran. */
  function offsetFromCenter(point: MapPoint): MapPoint {
    const box = surface.getBoundingClientRect();
    return {
      x: point.x - box.left - area.center.x,
      y: point.y - box.top - area.center.y,
    };
  }

  /** Centre et écartement des doigts posés. Un seul doigt n'a pas d'écartement. */
  function measureGesture() {
    const [first, second] = [...pointers.values()];
    if (!first) {
      return undefined;
    }
    const other = second ?? first;
    return {
      x: (first.x + other.x) / 2,
      y: (first.y + other.y) / 2,
      spread: second ? Math.hypot(second.x - first.x, second.y - first.y) : 0,
    };
  }

  function handlePointerDown(event: PointerEvent) {
    cancelAnimationFrame(animationFrame);
    target = view;
    const point = { x: event.clientX, y: event.clientY };
    // Le dessin visé se lit avant la capture, qui le remplace par la carte.
    // Un second doigt annonce un zoom, pas un appui.
    tap =
      event.isPrimary && event.button === 0 && event.target instanceof Element
        ? { ...point, target: event.target }
        : undefined;
    surface.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, point);
  }

  function handlePointerMove(event: PointerEvent) {
    const before = measureGesture();
    if (!before || !pointers.has(event.pointerId)) {
      return;
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (
      tap &&
      Math.hypot(event.clientX - tap.x, event.clientY - tap.y) >
        TAP_TOLERANCE_PIXELS
    ) {
      tap = undefined;
    }
    const after = measureGesture() ?? before;
    const moved = {
      ...view,
      x: view.x - (after.x - before.x) / view.scale,
      y: view.y - (after.y - before.y) / view.scale,
    };
    const stretch =
      before.spread > 0 && after.spread > 0 ? after.spread / before.spread : 1;
    moveByHand(
      zoomAround(
        moved,
        limitScale(view.scale * stretch),
        offsetFromCenter(after),
      ),
    );
  }

  function handlePointerUp(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (tap) {
      onTap(tap.target);
      tap = undefined;
    }
  }

  function handlePointerCancel(event: PointerEvent) {
    pointers.delete(event.pointerId);
    tap = undefined;
  }

  function handleWheel(event: WheelEvent) {
    event.preventDefault();
    const pixels =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? event.deltaY * WHEEL_LINE_PIXELS
        : event.deltaY;
    const speed = event.ctrlKey ? TRACKPAD_PINCH_ZOOM_SPEED : WHEEL_ZOOM_SPEED;
    const scale = limitScale(view.scale * Math.exp(-pixels * speed));
    const pointer = { x: event.clientX, y: event.clientY };
    moveByHand(zoomAround(view, scale, offsetFromCenter(pointer)));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => {
        panBy(-1, 0);
      },
      ArrowRight: () => {
        panBy(1, 0);
      },
      ArrowUp: () => {
        panBy(0, -1);
      },
      ArrowDown: () => {
        panBy(0, 1);
      },
      "+": controls.zoomIn,
      "=": controls.zoomIn,
      "-": controls.zoomOut,
    };
    const action = actions[event.key];
    if (action && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      action();
    }
  }

  function handleResize() {
    area = measureArea();
    cancelAnimationFrame(animationFrame);
    show(destination ? fitBounds(destination, area) : target);
    target = view;
  }

  const controls = {
    goTo,
    zoomIn: () => {
      zoomBy(BUTTON_ZOOM_FACTOR);
    },
    zoomOut: () => {
      zoomBy(1 / BUTTON_ZOOM_FACTOR);
    },
    destroy: () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      listeners.abort();
    },
  };

  const { signal } = listeners;
  surface.addEventListener("pointerdown", handlePointerDown, { signal });
  surface.addEventListener("pointermove", handlePointerMove, { signal });
  surface.addEventListener("pointerup", handlePointerUp, { signal });
  surface.addEventListener("pointercancel", handlePointerCancel, { signal });
  surface.addEventListener("wheel", handleWheel, { passive: false, signal });
  surface.addEventListener("keydown", handleKeyDown, { signal });
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(surface);
  resizeObserver.observe(freeArea);

  return controls;
}
