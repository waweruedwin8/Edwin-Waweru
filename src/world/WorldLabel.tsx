import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

type Vector = [number, number, number];
const ZERO: Vector = [0, 0, 0];

type LabelProps = {
  children: string;
  color: string;
  height: number;
  position?: Vector;
  rotation?: Vector;
  width: number;
  wrap?: boolean;
};

function labelLines(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return [...lines, line];
}

export function WorldLabel({
  children,
  color,
  height,
  position = ZERO,
  rotation = ZERO,
  width,
  wrap = false,
}: LabelProps) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(96, Math.ceil(width * 64));
    canvas.height = Math.max(32, Math.round(canvas.width * (height / width)));
    const context = canvas.getContext("2d");
    if (!context) return null;

    const size = Math.round(canvas.height * (wrap ? 0.27 : 0.68));
    const lineWidth = canvas.width * 0.95;
    context.font = `700 ${size}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.lineWidth = Math.max(2, size * 0.07);
    context.strokeStyle = "#091321";
    context.fillStyle = color;

    const lines = wrap ? labelLines(context, children, lineWidth) : [children];
    const lineHeight = Math.min(
      size * 1.16,
      (canvas.height - 4) / lines.length,
    );
    lines.forEach((line, index) => {
      const y =
        canvas.height / 2 + (index - (lines.length - 1) / 2) * lineHeight;
      context.strokeText(line, canvas.width / 2, y, lineWidth);
      context.fillText(line, canvas.width / 2, y, lineWidth);
    });

    const label = new CanvasTexture(canvas);
    label.colorSpace = SRGBColorSpace;
    return label;
  }, [children, color, height, width, wrap]);

  useEffect(() => () => texture?.dispose(), [texture]);

  if (!texture) return null;

  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
