import Svg, { Path } from "react-native-svg";
import { color } from "@/theme/tokens";

const HEIGHT = 32;

/**
 * Joins one row of evenly spaced faces to a single point: parents above it, or
 * children below it.
 */
export function TreeLines({ count, to }: { count: number; to: "below" | "above" }) {
  const at = (i: number) => ((i + 0.5) / count) * 100;
  const down = to === "below";
  const [rowY, pointY] = down ? [0, HEIGHT] : [HEIGHT, 0];
  const middle = HEIGHT / 2;
  const drops = Array.from({ length: count }, (_, i) => `M${at(i)} ${rowY}V${middle}`).join("");
  return (
    <Svg width="100%" height={HEIGHT} viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none">
      <Path
        d={`${drops}M${at(0)} ${middle}H${at(count - 1)}M50 ${middle}V${pointY}`}
        stroke={color.lineStrong}
        strokeWidth={4}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        fill="none"
      />
    </Svg>
  );
}
