import { atom } from "@frontguys/ds/atom";
import type { ComponentProps, CSSProperties, ReactElement, Ref } from "react";
import { useCallback, useEffect, useImperativeHandle, useRef } from "react";

import { SKELETON } from "../../features/swing/analysis";
import type { Landmark, PoseFrame } from "../../features/swing/analysis";

import styles from "./SwingPlayer.module.css";

const P = {
  /** Video and overlay, sized to the video aspect ratio */
  Root: atom("div", styles.root),
  /** Native video, native controls */
  Video: atom("video", styles.video),
  /** Skeleton overlay, ignored by pointers and assistive technologies */
  Overlay: atom("canvas", styles.overlay),
};

export default P;

interface SwingPlayerProps extends ComponentProps<typeof P.Root> {
  src: string;
  frames: PoseFrame[];
  /** Width / height */
  aspect: number;
  showSkeleton: boolean;
  /** Accessible name of the video */
  label: string;
  /** Played window, in seconds */
  trim: { start: number; end: number } | null;
  videoRef?: Ref<HTMLVideoElement | null>;
}

const MIN_VISIBILITY = 0.5;
const JOINT_RADIUS = 4;
const LINE_WIDTH = 3;
const OUTLINE_WIDTH = 6;

/** Pose la plus proche du temps donné (frames triées par temps) */
export const nearestFrame = (
  frames: PoseFrame[],
  t: number
): PoseFrame | null => {
  let lo = 0;
  let hi = frames.length - 1;
  if (hi < 0) {
    return null;
  }
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if ((frames[mid] as PoseFrame).t < t) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  const after = frames[lo] as PoseFrame;
  const before = frames[lo - 1];
  return before && t - before.t < after.t - t ? before : after;
};

const visible = (p: Landmark | undefined): p is Landmark =>
  !!p && p.v >= MIN_VISIBILITY;

const token = (el: Element, name: string): string =>
  getComputedStyle(el).getPropertyValue(name).trim();

const drawPose = (canvas: HTMLCanvasElement, pose: Landmark[] | null): void => {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!pose) {
    return;
  }
  const scale = window.devicePixelRatio || 1;
  const at = (p: Landmark): [number, number] => [
    p.x * canvas.width,
    p.y * canvas.height,
  ];
  const segments = SKELETON.flatMap(([a, b]) => {
    const pa = pose[a];
    const pb = pose[b];
    return visible(pa) && visible(pb) ? [[at(pa), at(pb)]] : [];
  });
  ctx.lineCap = "round";
  // Contour sombre puis trait clair : lisible sur tous les fonds
  for (const [width, color] of [
    [OUTLINE_WIDTH, token(canvas, "--core-rythm-grey-90")],
    [LINE_WIDTH, token(canvas, "--core-rythm-grey-00")],
  ] as const) {
    ctx.lineWidth = width * scale;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (const [[x1, y1], [x2, y2]] of segments as [
      [number, number],
      [number, number],
    ][]) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  }
  ctx.fillStyle = token(canvas, "--core-crayola-yellow-30");
  ctx.strokeStyle = token(canvas, "--core-rythm-grey-90");
  ctx.lineWidth = 2 * scale;
  for (const p of new Set(SKELETON.flat())) {
    const lm = pose[p];
    if (visible(lm)) {
      const [x, y] = at(lm);
      ctx.beginPath();
      ctx.arc(x, y, JOINT_RADIUS * scale, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }
};

/**
 * Swing video with native controls and an optional skeleton overlay drawn from the detected poses.
 * Playback loops inside the trimmed window around the swing.
 */
export const SwingPlayer = ({
  src,
  frames,
  aspect,
  showSkeleton,
  label,
  trim,
  videoRef,
  style,
  ...props
}: SwingPlayerProps): ReactElement => {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useImperativeHandle(videoRef, () => video.current as HTMLVideoElement, []);

  const draw = useCallback(() => {
    const v = video.current;
    const c = canvas.current;
    if (!(v && c)) {
      return;
    }
    const scale = window.devicePixelRatio || 1;
    const width = Math.round(c.clientWidth * scale);
    const height = Math.round(c.clientHeight * scale);
    if (c.width !== width || c.height !== height) {
      c.width = width;
      c.height = height;
    }
    drawPose(
      c,
      showSkeleton ? (nearestFrame(frames, v.currentTime)?.image ?? null) : null
    );
  }, [frames, showSkeleton]);

  useEffect(() => {
    const v = video.current;
    const c = canvas.current;
    if (!(v && c)) {
      return;
    }
    let raf = 0;
    const loop = (): void => {
      draw();
      if (trim && v.currentTime >= trim.end) {
        v.currentTime = trim.start;
      }
      if (!v.paused) {
        raf = requestAnimationFrame(loop);
      }
    };
    const onPlay = (): void => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };
    const onLoaded = (): void => {
      if (trim && v.currentTime < trim.start) {
        v.currentTime = trim.start;
      }
      draw();
    };
    const observer = new ResizeObserver(draw);
    observer.observe(c);
    v.addEventListener("play", onPlay);
    v.addEventListener("seeked", draw);
    v.addEventListener("loadeddata", onLoaded);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      v.removeEventListener("play", onPlay);
      v.removeEventListener("seeked", draw);
      v.removeEventListener("loadeddata", onLoaded);
    };
  }, [draw, trim]);

  return (
    <P.Root
      style={{ ...style, "--aspect": aspect } as CSSProperties}
      {...props}
    >
      <P.Video
        aria-label={label}
        controls
        muted
        playsInline
        preload="auto"
        ref={video}
        src={src}
      />
      <P.Overlay aria-hidden="true" ref={canvas} />
    </P.Root>
  );
};
