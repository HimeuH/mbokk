import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";
import { Avatar, Button, Notice, Text } from "@/components/ui";
import { pickPhoto } from "@/lib/photo";
import type { Person } from "@/lib/types";
import { space } from "@/theme/tokens";

/** Take a photo of the person, or of an old picture of them. */
export function PhotoStep({
  gender,
  photo,
  id = 0,
  onPhoto,
}: {
  gender: Person["gender"];
  photo: string | null;
  id?: number;
  onPhoto: (uri: string) => void;
}) {
  const t = useTranslations("Photo");
  const [problem, setProblem] = useState<"denied" | "failed" | null>(null);

  async function pick(from: "camera" | "library") {
    setProblem(null);
    try {
      const uri = await pickPhoto(from);
      if (uri === "denied") setProblem("denied");
      else if (uri) onPhoto(uri);
    } catch {
      setProblem("failed");
    }
  }

  return (
    <View style={styles.box}>
      <View style={styles.face}>
        <Avatar person={{ id, gender, photo_url: photo }} size={180} />
        {!photo && (
          <Text tone="inkSoft" center>
            {t("hint")}
          </Text>
        )}
      </View>
      {problem && <Notice tone="no">{t(problem)}</Notice>}
      <Button label={t("take")} icon="camera" tone={photo ? "soft" : "brand"} onPress={() => void pick("camera")} />
      <Button label={t("choose")} icon="picture" tone="soft" onPress={() => void pick("library")} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.m },
  face: { alignItems: "center", gap: space.m, paddingVertical: space.l },
});
