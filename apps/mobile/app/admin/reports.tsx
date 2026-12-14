import { StyleSheet, Text, View } from "react-native";
import { Card, Header, MetricCard, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const reports = [
  ["Student reports", "20 submitted", "This week"],
  ["Developer reports", "5 submitted", "This week"],
  ["Pending review", "3 items", "Admin action"]
];

export default function AdminReportsScreen() {
  return (
    <Screen>
      <Header eyebrow="Admin" title="Sunday reports" subtitle="Grouped weekly student and mentor reports with AI summaries and admin remarks." />
      <View style={styles.metrics}>
        <MetricCard label="Student reports" value="20" tone="green" />
        <MetricCard label="Mentor reports" value="5" tone="purple" />
      </View>
      <Card>
        <SectionTitle title="Report queue" />
        {reports.map(([title, count, note]) => (
          <View key={title} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.body}>{note}</Text>
            </View>
            <Pill label={count} tone="blue" />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metrics: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
  row: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between", borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  copy: { flex: 1 },
  title: { color: colors.ink, fontWeight: "800" },
  body: { color: colors.muted }
});
