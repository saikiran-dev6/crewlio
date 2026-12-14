import { StyleSheet, Text, View } from "react-native";
import { Card, Header, MetricCard, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const students = [
  ["Aarav Reddy", "3 assigned", "2 approved", "68% portfolio"],
  ["Saanvi Sharma", "2 assigned", "1 correction", "52% portfolio"],
  ["Vivaan Iyer", "4 assigned", "3 approved", "76% portfolio"]
];

export default function StudentProgressScreen() {
  return (
    <Screen>
      <Header eyebrow="Progress" title="Student progress" subtitle="Track assigned work, review status, portfolio growth, and students needing improvement." />
      <View style={styles.metrics}>
        <MetricCard label="Active students" value="18" tone="blue" />
        <MetricCard label="Need support" value="4" tone="gold" />
      </View>
      <Card>
        <SectionTitle title="Mentor roster" />
        {students.map(([name, assigned, approved, portfolio]) => (
          <View key={name} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{name}</Text>
              <Text style={styles.body}>{assigned} - {approved}</Text>
            </View>
            <Pill label={portfolio} tone="green" />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.xs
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
