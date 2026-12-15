import { useEffect, useRef } from "react";
import type { Frame, Palette, Shape } from "./types";
import { BarsRenderer } from "./barsRenderer";
import { loadPainter } from "./shapes";
import { useElementSize } from "@/hooks/useElementSize";
import { useStore } from "@/store";
import { selectSpeed } from "@/modules/engine";
import { moveDuration } from "@/utils/speed";

type Props = {
  frame: Frame;
  values: readonly number[];
  mode: Shape;
  /** State colours by default; the rainbow colours by value. */
  palette?: Palette;
  /** A soft light under the shape (Show). */
  glow?: boolean;
  celebrate: boolean;
  /** Changes when a new array is generated. */
  runId: number;
  label: string;
  /** Callouts on the bars (compared values, pivot). Off for small race lanes. */
  annotate?: boolean;
  /** Items to label with their values anyway (the open guess question's). */
  labels?: readonly number[];
  /** Every bar shows its value (guess mode). */
  labelAll?: boolean;
};

/** A canvas that draws one frame and animates into the next. Fills its parent. */
export const ArrayCanvas = ({
  frame,
  values,
  mode,
  palette = "state",
  glow = false,
  celebrate,
  runId,
  label,
  annotate = false,
  labels,
  labelAll = false,
}: Props) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<BarsRenderer | null>(null);
  const { width, height } = useElementSize(wrapperRef);
  const speed = useStore((s) => selectSpeed(s));
  const isScrubbing = useStore((s) => s.isScrubbing);

  useEffect(() => {
    const renderer = new BarsRenderer(canvasRef.current!);
    rendererRef.current = renderer;
    return () => renderer.destroy();
  }, []);

  // The canvas reads its colors from the theme's CSS variables.
  const theme = useStore((s) => s.theme);
  useEffect(() => {
    rendererRef.current?.refreshColors();
  }, [theme]);

  useEffect(() => {
    rendererRef.current?.resize(width, height, window.devicePixelRatio || 1);
  }, [width, height]);

  useEffect(() => {
    rendererRef.current?.update({
      frame,
      values,
      mode,
      palette,
      glow,
      moveDuration: isScrubbing ? 0 : moveDuration(speed),
      celebrate,
      runId,
      annotate,
      labels,
      labelAll,
    });
  }, [frame, values, mode, palette, glow, speed, isScrubbing, celebrate, runId, annotate, labels, labelAll]);

  // Shapes other than bars load on demand (shapes.ts). The renderer keeps the shape it drew last
  // until the new one is here; the canvas keeps its size throughout.
  useEffect(() => {
    let current = true;
    loadPainter(mode).then(
      () => current && rendererRef.current?.redraw(),
      () => {},
    );
    return () => {
      current = false;
    };
  }, [mode]);

  return (
    <div ref={wrapperRef} className="relative w-full flex-1 min-h-0">
      <canvas ref={canvasRef} role="img" aria-label={label} className="absolute inset-0 w-full h-full" />
    </div>
  );
};
