import { Image } from "expo-image";
import { View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { color, portrait, portraitHeadwear, portraitSkin, radius } from "@/theme/tokens";

export interface AvatarPerson {
  id: number;
  gender: "male" | "female";
  photo_url: string | null;
}

/**
 * A person. Without a photo it draws a figure with no face: these are real
 * ancestors, so the app never invents what they looked like.
 */
export function Avatar({ person, size = 56, ring }: { person: AvatarPerson; size?: number; ring?: boolean }) {
  const border = ring ? Math.max(3, Math.round(size * 0.04)) : 0;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.full,
        overflow: "hidden",
        borderWidth: border,
        borderColor: color.brand,
        backgroundColor: color.surface,
      }}
    >
      {person.photo_url ? (
        <Image source={person.photo_url} style={{ flex: 1 }} contentFit="cover" transition={150} />
      ) : (
        <Figure id={person.id} gender={person.gender} />
      )}
    </View>
  );
}

function Figure({ id, gender }: { id: number; gender: "male" | "female" }) {
  const { ground, cloth } = portrait[id % portrait.length] ?? portrait[0];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Rect width={100} height={100} fill={ground} />
      {gender === "female" ? (
        <>
          <Path d="M20 100Q18 40 30 28Q50 8 70 28Q82 40 80 100Z" fill={cloth} />
          <Path d="M34 46Q34 28 50 28T66 46Q66 66 50 66T34 46Z" fill={portraitSkin} />
        </>
      ) : (
        <>
          <Path d="M8 100Q10 74 50 72Q90 74 92 100Z" fill={cloth} />
          <Path d="M42 58h16v16Q50 82 42 74Z" fill={portraitSkin} />
          <Circle cx={50} cy={45} r={19} fill={portraitSkin} />
          <Path d="M31 38Q30 18 50 18T69 38Q50 31 31 38Z" fill={portraitHeadwear} />
        </>
      )}
    </Svg>
  );
}
