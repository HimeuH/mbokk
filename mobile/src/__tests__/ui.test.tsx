import { fireEvent, render, screen } from "@testing-library/react-native";
import { Avatar, Button, Text } from "@/components/ui";
import { color, font } from "@/theme/tokens";

test("Arabic text uses the Arabic face, French does not", async () => {
  await render(
    <>
      <Text>سرين مختار سل</Text>
      <Text>Fatou Diop</Text>
      <Text>Famille Syll · سل</Text>
    </>,
  );
  expect(screen.getByText("سرين مختار سل")).toHaveStyle({ fontFamily: font.arabic, writingDirection: "rtl" });
  expect(screen.getByText("Famille Syll · سل")).toHaveStyle({ fontFamily: font.arabic, writingDirection: "ltr" });
  expect(screen.getByText("Fatou Diop")).toHaveStyle({ fontFamily: font.regular });
});

test("a busy or disabled button cannot be pressed", async () => {
  const onPress = jest.fn();
  await render(
    <>
      <Button label="Suivant" icon="yes" onPress={onPress} />
      <Button label="Envoi" icon="yes" onPress={onPress} busy />
      <Button label="Bloqué" icon="yes" onPress={onPress} disabled />
    </>,
  );
  await fireEvent.press(screen.getByRole("button", { name: "Envoi" }));
  await fireEvent.press(screen.getByRole("button", { name: "Bloqué" }));
  expect(onPress).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("button", { name: "Suivant" }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("a person without a photo still renders", async () => {
  await render(<Avatar person={{ id: 7, gender: "female", photo_url: null }} />);
  expect(screen.toJSON()).not.toBeNull();
});

/** WCAG contrast between two hex colours. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r = 0, g = 0, bl = 0] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi = 0, lo = 0] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test.each([
  ["ink", "bg"],
  ["inkSoft", "bg"],
  ["inkSoft", "surface"],
  ["brand", "brandTint"],
  ["onBrand", "brand"],
  ["onBrandSoft", "brand"],
  ["onBrand", "brandKey"],
  ["onVoiceTint", "voiceTint"],
  ["onYes", "yes"],
  ["yes", "yesTint"],
  ["onNo", "no"],
  ["no", "noTint"],
] as const)("%s on %s is readable (WCAG AA)", (ink, bg) => {
  expect(contrast(color[ink], color[bg])).toBeGreaterThanOrEqual(4.5);
});
