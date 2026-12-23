import { Pressable, StyleSheet } from "react-native";
import { Avatar, Text } from "@/components/ui";
import type { AvatarPerson } from "@/components/ui/avatar";
import { fullName } from "@/lib/person";
import type { Person } from "@/lib/types";
import { space } from "@/theme/tokens";

interface FaceBase {
  /** Who they are here: "Père", "Épouse". Their name goes below it. */
  role?: string;
  size?: number;
  ring?: boolean;
  onPress?: () => void;
}

/** A real person, or a figure standing for a kind of person ("Fille"). */
type FaceProps = FaceBase & ({ person: Person; label?: undefined } | { person: AvatarPerson; label: string });

/** A face with its name: always a person, always pressable to open them. */
export function Face({ role, size = 72, ring, onPress, ...who }: FaceProps) {
  const { person } = who;
  const name = who.label ?? fullName(who.person);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={role ? `${role}, ${name}` : name}
      onPress={onPress}
      style={({ pressed }) => [styles.face, { width: Math.max(size, 104) }, pressed && styles.pressed]}
    >
      <Avatar person={person} size={size} ring={ring} />
      {role && (
        <Text variant="label" center>
          {role}
        </Text>
      )}
      <Text variant={who.label ? "label" : "small"} tone={role ? "inkSoft" : "ink"} center numberOfLines={4}>
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: { maxWidth: "100%", alignItems: "center", gap: space.xs },
  pressed: { opacity: 0.5 },
});
