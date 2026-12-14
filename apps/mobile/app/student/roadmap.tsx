import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const roadmap = [
  ["HTML/CSS basics", "COMPLETED"],
  ["Responsive Android layout", "IN_PROGRESS"],
  ["Client task draft", "NEXT"],
  ["Mentor corrections", "LOCKED"],
  ["Verified portfolio badge", "LOCKED"]
];

export default function LearningRoadmapScreen() {
  return (
    <Screen>
      <Header eyebrow="Learn" title="Learning roadmap" subtitle="A practical path from fundamentals to client-ready portfolio proof." />
      <Card>
        <SectionTitle title="Website development track" action={<Pill label="64%" tone="green" />} />
        {roadmap.map(([title, status], index) => (
          <View key={title} style={styles.row}>
            <View style={[styles.dot, status === "COMPLETED" && styles.done]} />
            <View style={styles.copy}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.body}>Step {index + 1} - {status}</Text>
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "center"
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.border
  },
  done: {
    backgroundColor: colors.green
  },
  copy: {
    flex: 1
  },
  title: {
    color: colors.ink,
    fontWeight: "800"
  },
  body: {
    color: colors.muted
  }
});
