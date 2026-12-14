import { StyleSheet, Text, View } from "react-native";
import { Card, Header, MetricCard, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const payments = [
  ["Spice Street Website", "INR 7,000", "RELEASED"],
  ["Campus Brew Poster Pack", "INR 8,400", "PAID"],
  ["IronPulse SEO", "INR 7,000", "PENDING_RELEASE"]
];

export default function DeveloperEarningsScreen() {
  return (
    <Screen>
      <Header eyebrow="Earnings" title="Developer payment share" subtitle="Manual MVP tracking keeps Razorpay-ready fields and release status visible." />
      <View style={styles.metrics}>
        <MetricCard label="Total share" value="INR 42k" tone="green" />
        <MetricCard label="Pending release" value="INR 14k" tone="gold" />
      </View>
      <Card>
        <SectionTitle title="Project payments" />
        {payments.map(([project, amount, status]) => (
          <View key={project} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{project}</Text>
              <Text style={styles.body}>{amount}</Text>
            </View>
            <Pill label={status} tone={status === "RELEASED" ? "green" : "gold"} />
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
