import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Avatar } from "@/components/ui";
import { color } from "@/theme/tokens";

const PEOPLE = [
  { id: 2, gender: "male", x: 70, y: 0, size: 84 },
  { id: 5, gender: "female", x: 166, y: 0, size: 84 },
  { id: 1, gender: "female", x: 0, y: 140, size: 76 },
  { id: 3, gender: "male", x: 110, y: 126, size: 100 },
  { id: 4, gender: "male", x: 244, y: 140, size: 76 },
] as const;

/** A family as a picture, for the screens before there is a real one. */
export function FamilyMark() {
  return (
    <View style={{ width: 320, height: 228, direction: "ltr" }} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={320} height={228} style={{ position: "absolute" }}>
        <Path
          d="M112 80V96Q112 108 124 108H196Q208 108 208 96V80M160 108V130M38 150V120Q38 108 50 108H270Q282 108 282 120V150"
          stroke={color.lineStrong}
          strokeWidth={4}
          fill="none"
        />
      </Svg>
      {PEOPLE.map(({ id, gender, x, y, size }) => (
        <View key={id} style={{ position: "absolute", start: x, top: y }}>
          <Avatar person={{ id, gender, photo_url: null }} size={size} />
        </View>
      ))}
    </View>
  );
}
