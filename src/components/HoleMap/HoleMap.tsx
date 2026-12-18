import { Button, IconButton, SrOnly } from "@frontguys/ds";
import { atom } from "@frontguys/ds/atom";
import { Minus, Plus } from "@frontguys/ds/icons";
import type {
  ComponentProps,
  KeyboardEvent,
  PointerEvent,
  ReactElement,
} from "react";
import { useEffect, useMemo, useRef, useState } from "react";

import { bearing, distance, localFrame } from "../../features/courses/geo";
import type {
  Green,
  Hazard,
  Hole,
  LonLat,
  Tee,
} from "../../features/courses/types";
import {
  ORTHO_ATTRIBUTION,
  ORTHO_ZOOM,
  tileOrigin,
  tilesForBbox,
  tileUrl,
} from "../../features/map/tiles";

import styles from "./HoleMap.module.css";

const M = {
  /** Map drawing */
  Svg: atom("svg", styles.svg),
  /** Wrapper, keeps the attribution under the drawing */
  Root: atom("figure", styles.root),
};

export default M;

export type MeasureHandle = "aim" | "target";

interface HoleMapProps extends Omit<ComponentProps<typeof M.Root>, "children"> {
  hole: Hole;
  green?: Green;
  /** Obstacles du golf : seuls ceux qui tombent dans le cadre sont visibles */
  hazards: Hazard[];
  fairways?: LonLat[][];
  tees?: Tee[];
  player?: LonLat;
  /** Origine de la mesure : joueur ou départ */
  start: LonLat;
  startLabel: string;
  aim: LonLat | null;
  target: LonLat;
  onAimChange: (position: LonLat | null) => void;
  onTargetChange: (position: LonLat) => void;
  /** Point placé par un simple toucher sur la carte (alternative au glisser, WCAG 2.5.7) */
  placeMode: MeasureHandle;
  formatDistance: (meters: number) => string;
  /** Alternative textuelle du schéma */
  label: string;
  /** Affiche les photos aériennes IGN sous le tracé */
  photos?: boolean;
}

type Point = [number, number];

const PADDING_M = 30;
const MIN_WIDTH_M = 120;
const MIN_ASPECT = 0.55;
const PLAYER_RANGE_M = 700;
const MAX_TILES = 80;
const TILE_OVERLAP_M = 0.4;
const MAX_ZOOM = 6;
const ZOOM_STEP = 1.5;
/** À partir de ce zoom, les photos passent au niveau de détail supérieur */
const DETAIL_ZOOM_FROM = 2;

type Gesture =
  | {
      mode: "tap" | "pan";
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
    }
  | { mode: "pinch"; startDistance: number; startZoom: number };
/** Pas du déplacement au clavier, en mètres (Maj : 1 m) */
const KEY_STEP_M = 5;
/** Rayon de la zone tactile des poignées, en pixels CSS (cible de 44 px) */
const HIT_RADIUS_PX = 22;
const HANDLE_RADIUS_PX = 9;
const LABEL_SIZE_PX = 14;
/** Au-delà, un toucher est un défilement et non un placement */
const TAP_TOLERANCE_PX = 8;
const NO_FAIRWAYS: LonLat[][] = [];
const NO_TEES: Tee[] = [];

const HAZARD_CLASS: Record<Hazard["kind"], string | undefined> = {
  bunker: styles.bunker,
  lateral_water: styles.water,
  out_of_bounds: styles.out,
  water: styles.water,
};

const toPath = (pts: Point[]): string =>
  pts.map(([x, y]) => `${x},${y}`).join(" ");

const KEY_VECTORS: Record<string, Point> = {
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
};

/**
 * Hole map, tee at the bottom and green at the top, over IGN aerial photos.
 * The aim point and the target can be dragged, placed with a tap, or moved with the arrow keys.
 */
export const HoleMap = ({
  hole,
  green,
  hazards,
  fairways = NO_FAIRWAYS,
  tees = NO_TEES,
  player,
  start,
  startLabel,
  aim,
  target,
  onAimChange,
  onTargetChange,
  placeMode,
  formatDistance,
  label,
  photos = true,
  ...props
}: HoleMapProps): ReactElement => {
  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);
  const [scale, setScale] = useState(1);
  const [announcement, setAnnouncement] = useState("");

  // Repère fixe pour le trou : départ en bas, green en haut
  const geometry = useMemo(() => {
    const origin = hole.line[0] as LonLat;
    const end = green?.center ?? (hole.line.at(-1) as LonLat);
    const frame = localFrame(origin);
    const angle = (bearing(origin, end) * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const project = (p: LonLat): Point => {
      const [x, y] = frame.toLocal(p);
      return [x * cos - y * sin, -(x * sin + y * cos)];
    };
    const unproject = ([sx, sy]: Point): LonLat => {
      const rx = sx;
      const ry = -sy;
      return frame.toLonLat([rx * cos + ry * sin, -rx * sin + ry * cos]);
    };
    return { frame, project, unproject, rotation: (-angle * 180) / Math.PI };
  }, [hole, green]);

  const { project, unproject } = geometry;

  // Cadre calculé sur le trou seul : il ne bouge pas pendant qu'on déplace les points
  const baseBox = useMemo(() => {
    const showPlayer =
      player && distance(player, hole.line[0] as LonLat) < PLAYER_RANGE_M;
    const pts = [
      ...hole.line,
      ...(green?.outline ?? []),
      ...(showPlayer && player ? [player] : []),
    ].map(project);
    const xs = pts.map(([x]) => x);
    const ys = pts.map(([, y]) => y);
    const minY = Math.min(...ys) - PADDING_M;
    const height = Math.max(...ys) + PADDING_M - minY;
    const center = (Math.min(...xs) + Math.max(...xs)) / 2;
    const width = Math.max(
      Math.max(...xs) - Math.min(...xs) + 2 * PADDING_M,
      MIN_WIDTH_M,
      height * MIN_ASPECT
    );
    return { x: center - width / 2, y: minY, width, height };
  }, [hole, green, player, project]);

  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<Point | null>(null);

  // Cadre affiché : le cadre du trou, agrandi autour de `center` sans jamais en sortir
  const viewBox = useMemo(() => {
    const width = baseBox.width / zoom;
    const height = baseBox.height / zoom;
    const [cx, cy] = center ?? [
      baseBox.x + baseBox.width / 2,
      baseBox.y + baseBox.height / 2,
    ];
    const x = Math.min(
      Math.max(cx - width / 2, baseBox.x),
      baseBox.x + baseBox.width - width
    );
    const y = Math.min(
      Math.max(cy - height / 2, baseBox.y),
      baseBox.y + baseBox.height - height
    );
    return { x, y, width, height };
  }, [baseBox, zoom, center]);

  /** Zoome en gardant `focus` immobile à l'écran (centre du cadre par défaut) */
  const zoomAt = (next: number, focus?: Point): void => {
    const bounded = Math.min(MAX_ZOOM, Math.max(1, next));
    const current: Point = [
      viewBox.x + viewBox.width / 2,
      viewBox.y + viewBox.height / 2,
    ];
    const [fx, fy] = focus ?? current;
    const ratio = zoom / bounded;
    setZoom(bounded);
    setCenter(
      bounded === 1
        ? null
        : [fx + (current[0] - fx) * ratio, fy + (current[1] - fy) * ratio]
    );
  };

  const tiles = useMemo(() => {
    if (!photos) {
      return [];
    }
    const corners: Point[] = [
      [viewBox.x, viewBox.y],
      [viewBox.x + viewBox.width, viewBox.y],
      [viewBox.x, viewBox.y + viewBox.height],
      [viewBox.x + viewBox.width, viewBox.y + viewBox.height],
    ];
    const lonlats = corners.map(unproject);
    const lons = lonlats.map(([lon]) => lon);
    const lats = lonlats.map(([, lat]) => lat);
    const bbox: [number, number, number, number] = [
      Math.min(...lons),
      Math.min(...lats),
      Math.max(...lons),
      Math.max(...lats),
    ];
    // Zoom 19 par-dessus le 18 quand on agrandit : hors ligne, seul le 18 est en cache et reste visible dessous
    const list = [
      ...tilesForBbox(bbox, ORTHO_ZOOM),
      ...(zoom >= DETAIL_ZOOM_FROM ? tilesForBbox(bbox, ORTHO_ZOOM + 1) : []),
    ];
    if (list.length > MAX_TILES) {
      return [];
    }
    // Les tuiles sont posées dans le repère non tourné (est, nord inversé), puis tournées en bloc
    return list.map((tile) => {
      const [x0, y0] = geometry.frame.toLocal(tileOrigin(tile));
      const [x1, y1] = geometry.frame.toLocal(
        tileOrigin({ ...tile, x: tile.x + 1, y: tile.y + 1 })
      );
      // Léger recouvrement : évite les fines coutures entre tuiles une fois le bloc tourné
      return {
        key: `${tile.z}-${tile.x}-${tile.y}`,
        href: tileUrl(tile),
        x: x0 - TILE_OVERLAP_M,
        y: -y0 - TILE_OVERLAP_M,
        width: x1 - x0 + 2 * TILE_OVERLAP_M,
        height: y0 - y1 + 2 * TILE_OVERLAP_M,
      };
    });
  }, [photos, viewBox, unproject, geometry.frame, zoom]);

  // Unités du dessin par pixel CSS, pour garder poignées, traits et textes à taille constante
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const update = (): void => {
      const { width, height } = svg.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setScale(Math.max(viewBox.width / width, viewBox.height / height));
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [viewBox]);

  const toMap = (event: PointerEvent<SVGElement>): LonLat | null => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!(svg && matrix)) {
      return null;
    }
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse()
    );
    return unproject([point.x, point.y]);
  };

  const describe = (): string => {
    if (aim) {
      return `${startLabel} vers la visée ${formatDistance(distance(start, aim))}, visée vers la cible ${formatDistance(distance(aim, target))}.`;
    }
    return `${startLabel} vers la cible ${formatDistance(distance(start, target))}.`;
  };

  const move = (handle: MeasureHandle, position: LonLat): void => {
    if (handle === "aim") {
      onAimChange(position);
    } else {
      onTargetChange(position);
    }
  };

  const onHandleKeyDown =
    (handle: MeasureHandle, position: LonLat) =>
    (event: KeyboardEvent<SVGGElement>) => {
      if (
        handle === "aim" &&
        (event.key === "Delete" || event.key === "Backspace")
      ) {
        event.preventDefault();
        onAimChange(null);
        setAnnouncement("Point de visée retiré.");
        return;
      }
      const vector = KEY_VECTORS[event.key];
      if (!vector) {
        return;
      }
      event.preventDefault();
      const step = event.shiftKey ? 1 : KEY_STEP_M;
      const [x, y] = project(position);
      move(handle, unproject([x + vector[0] * step, y + vector[1] * step]));
    };

  const handleProps = (handle: MeasureHandle, position: LonLat) => ({
    "aria-label": `${handle === "aim" ? "Point de visée" : "Cible"}, ${formatDistance(distance(start, position))} de ${startLabel.toLowerCase()}. Flèches pour déplacer de 5 m, Maj et flèches pour 1 m${handle === "aim" ? ", Suppr pour retirer" : ""}.`,
    "aria-roledescription": "point déplaçable",
    className: styles.handle,
    onKeyDown: onHandleKeyDown(handle, position),
    onKeyUp: () => setAnnouncement(describe()),
    onPointerDown: (event: PointerEvent<SVGGElement>) => {
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<SVGGElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        const next = toMap(event);
        if (next) {
          move(handle, next);
        }
      }
    },
    onPointerUp: (event: PointerEvent<SVGGElement>) => {
      event.currentTarget.releasePointerCapture(event.pointerId);
      setAnnouncement(describe());
    },
    role: "button",
    tabIndex: 0,
  });

  const [sx, sy] = project(start);
  const [tx, ty] = project(target);
  const aimPt = aim ? project(aim) : null;
  const playerPt = player ? project(player) : null;
  const hit = HIT_RADIUS_PX * scale;
  const dot = HANDLE_RADIUS_PX * scale;
  const fontSize = LABEL_SIZE_PX * scale;

  const segmentLabel = (
    from: Point,
    to: Point,
    meters: number
  ): ReactElement => {
    const [x0, y0] = from;
    const [x1, y1] = to;
    return (
      <text
        className={styles.label}
        fontSize={fontSize}
        strokeWidth={fontSize / 3}
        textAnchor="start"
        x={(x0 + x1) / 2 + fontSize * 0.8}
        y={(y0 + y1) / 2}
      >
        {formatDistance(meters)}
      </text>
    );
  };

  const toSvgPoint = (clientX: number, clientY: number): Point | null => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) {
      return null;
    }
    const point = new DOMPoint(clientX, clientY).matrixTransform(
      matrix.inverse()
    );
    return [point.x, point.y];
  };

  const pinchMetrics = (): { distance: number; middle: Point | null } => {
    const [a, b] = [...pointers.current.values()];
    if (!(a && b)) {
      return { distance: 0, middle: null };
    }
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      middle: toSvgPoint((a.x + b.x) / 2, (a.y + b.y) / 2),
    };
  };

  // Un doigt : toucher pour placer, glisser pour déplacer la vue une fois zoomé. Deux doigts : pincer pour zoomer.
  const onPointerDown = (event: PointerEvent<SVGSVGElement>): void => {
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    if (pointers.current.size === 2) {
      gesture.current = {
        mode: "pinch",
        startDistance: pinchMetrics().distance,
        startZoom: zoom,
      };
    } else if (pointers.current.size === 1) {
      const { clientX: x, clientY: y } = event;
      gesture.current = {
        mode: "tap",
        startX: x,
        startY: y,
        lastX: x,
        lastY: y,
      };
    }
    if (zoom > 1 || pointers.current.size === 2) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>): void => {
    if (!pointers.current.has(event.pointerId)) {
      return;
    }
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const { current } = gesture;
    if (current?.mode === "pinch") {
      const { distance: d, middle } = pinchMetrics();
      if (current.startDistance > 0 && middle) {
        zoomAt((current.startZoom * d) / current.startDistance, middle);
      }
      return;
    }
    if (!current || zoom <= 1) {
      return;
    }
    const moved = Math.hypot(
      event.clientX - current.startX,
      event.clientY - current.startY
    );
    if (current.mode === "tap" && moved <= TAP_TOLERANCE_PX) {
      return;
    }
    const dx = (event.clientX - current.lastX) * scale;
    const dy = (event.clientY - current.lastY) * scale;
    gesture.current = {
      ...current,
      mode: "pan",
      lastX: event.clientX,
      lastY: event.clientY,
    };
    setCenter([
      viewBox.x + viewBox.width / 2 - dx,
      viewBox.y + viewBox.height / 2 - dy,
    ]);
  };

  const onPointerEnd = (event: PointerEvent<SVGSVGElement>): void => {
    pointers.current.delete(event.pointerId);
    const { current } = gesture;
    if (pointers.current.size > 0) {
      return;
    }
    gesture.current = null;
    if (current?.mode !== "tap" || event.type === "pointercancel") {
      return;
    }
    if (
      Math.hypot(
        event.clientX - current.startX,
        event.clientY - current.startY
      ) > TAP_TOLERANCE_PX
    ) {
      return;
    }
    const position = toMap(event);
    if (position) {
      move(placeMode, position);
      setAnnouncement(
        `${placeMode === "aim" ? "Point de visée placé" : "Cible déplacée"}. ${describe()}`
      );
    }
  };

  // Molette avec Ctrl, ou pincement sur pavé tactile : zoom sous le pointeur (écouteur non passif pour bloquer le zoom de page)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const onWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey) {
        return;
      }
      event.preventDefault();
      const focus = toSvgPoint(event.clientX, event.clientY) ?? undefined;
      zoomAt(zoom * (event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP), focus);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  });

  return (
    <M.Root {...props}>
      <M.Svg
        aria-label={label}
        className={zoom > 1 ? styles.zoomed : undefined}
        onPointerCancel={onPointerEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        preserveAspectRatio="xMidYMid meet"
        ref={svgRef}
        // Image nommée ; les poignées déplaçables restent atteignables au clavier à l'intérieur
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="group"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
      >
        <g aria-hidden="true" transform={`rotate(${geometry.rotation})`}>
          {tiles.map((t) => (
            <image
              height={t.height}
              href={t.href}
              key={t.key}
              preserveAspectRatio="none"
              width={t.width}
              x={t.x}
              y={t.y}
            />
          ))}
        </g>
        <g aria-hidden="true">
          {fairways.map((ring, i) => (
            // oxlint-disable-next-line react/no-array-index-key
            <polygon
              className={styles.fairway}
              key={i}
              points={toPath(ring.map(project))}
            />
          ))}
          {hazards.map((h) => (
            <polygon
              className={HAZARD_CLASS[h.kind]}
              key={h.id}
              points={toPath(h.outline.map(project))}
            />
          ))}
          {green && (
            <polygon
              className={styles.green}
              points={toPath(green.outline.map(project))}
            />
          )}
          {tees.map((t) => {
            const [x, y] = project(t.position);
            return (
              <rect
                className={styles.tee}
                height={dot}
                key={t.id}
                width={dot}
                x={x - dot / 2}
                y={y - dot / 2}
              />
            );
          })}
          {aimPt ? (
            <>
              <polyline
                className={styles.measure}
                points={toPath([[sx, sy], aimPt, [tx, ty]])}
              />
              {segmentLabel([sx, sy], aimPt, distance(start, aim as LonLat))}
              {segmentLabel(aimPt, [tx, ty], distance(aim as LonLat, target))}
            </>
          ) : (
            <>
              <polyline
                className={styles.measure}
                points={toPath([
                  [sx, sy],
                  [tx, ty],
                ])}
              />
              {segmentLabel([sx, sy], [tx, ty], distance(start, target))}
            </>
          )}
          <circle className={styles.start} cx={sx} cy={sy} r={dot * 0.8} />
          {playerPt && (
            <circle
              className={styles.player}
              cx={playerPt[0]}
              cy={playerPt[1]}
              r={dot}
            />
          )}
        </g>
        {aim && aimPt && (
          <g {...handleProps("aim", aim)}>
            <circle
              className={styles.hit}
              cx={aimPt[0]}
              cy={aimPt[1]}
              r={hit}
            />
            <circle
              className={styles.aim}
              cx={aimPt[0]}
              cy={aimPt[1]}
              r={dot}
            />
          </g>
        )}
        <g {...handleProps("target", target)}>
          <circle className={styles.hit} cx={tx} cy={ty} r={hit} />
          <circle className={styles.target} cx={tx} cy={ty} r={dot} />
          <circle className={styles.targetCenter} cx={tx} cy={ty} r={dot / 3} />
        </g>
      </M.Svg>
      <div className={styles.controls}>
        <IconButton
          aria-label="Zoomer"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => zoomAt(zoom * ZOOM_STEP)}
          variant="secondary"
        >
          <Plus />
        </IconButton>
        <IconButton
          aria-label="Dézoomer"
          disabled={zoom <= 1}
          onClick={() => zoomAt(zoom / ZOOM_STEP)}
          variant="secondary"
        >
          <Minus />
        </IconButton>
        <Button disabled={zoom <= 1} onClick={() => zoomAt(1)} variant="ghost">
          Trou entier
        </Button>
      </div>
      {photos && (
        <figcaption className={styles.attribution}>
          {ORTHO_ATTRIBUTION}
        </figcaption>
      )}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
      <SrOnly aria-atomic="true" role="status">
        {announcement}
      </SrOnly>
    </M.Root>
  );
};
