import { View } from "react-native";
import { color, radius, touch, type ColorName } from "@/theme/tokens";
import { Icon, type IconName } from "./icon";

export function IconDisc({
  name,
  size = touch.base,
  tone = "brandTint",
  ink = "brand",
}: {
  name: IconName;
  size?: number;
  tone?: ColorName;
  ink?: ColorName;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.full,
        backgroundColor: color[tone],
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={name} tone={ink} size={Math.round(size * 0.48)} />
    </View>
  );
}
