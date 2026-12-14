import { StyleSheet, Text, View } from "react-native";
import { Card, Header, MetricCard, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const history = [
  ["CRW-BIR-4821", "Aarav Reddy", "INR 320 bill"],
  ["CRW-CAF-1188", "Saanvi Sharma", "INR 240 bill"],
  ["CRW-GYM-7622", "Vivaan Iyer", "INR 500 bill"]
];

export default function RedemptionHistoryScreen() {
  return (
    <Screen>
      <Header eyebrow="Partner" title="Redemption history" subtitle="Every verified coupon code is stored with partner, student, bill, and points spent." />
      <View style={styles.metrics}>
        <MetricCard label="Today" value="7" tone="green" />
        <MetricCard label="Total visits" value="83" tone="blue" />
      </View>
      <Card>
        <SectionTitle title="Verified codes" />
        {history.map(([code, student, bill]) => (
          <View key={code} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{code}</Text>
              <Text style={styles.body}>{student} - {bill}</Text>
            </View>
            <Pill label="REDEEMED" tone="green" />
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
    gap: spacing.sm,
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.xs
  },
  copy: { flex: 1 },
  title: { color: colors.ink, fontWeight: "800" },
  body: { color: colors.muted }
});
