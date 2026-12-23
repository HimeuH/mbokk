import { IconDisc, Row, type IconName } from "@/components/ui";

/** One answer among a few. The chosen one is ticked, not only coloured. */
export function Choice({ icon, title, selected, onPress }: { icon: IconName; title: string; selected: boolean; onPress: () => void }) {
  return (
    <Row
      lead={<IconDisc name={icon} />}
      title={title}
      selected={selected}
      trailing={selected ? <IconDisc name="yes" size={36} tone="yes" ink="onYes" /> : null}
      onPress={onPress}
    />
  );
}
