import { StyleSheet, Text, View } from "react-native";
import { Card, Header, MetricCard, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";
import { adminApi } from "../../src/lib/api";
import { useState } from "react";

const splits = [
  ["Developer share", "INR 7,000"],
  ["Student cash share", "INR 1,000"],
  ["Reward pool", "INR 500"],
  ["Platform commission", "INR 1,500"]
];

export default function AdminPaymentsScreen() {
  const [status, setStatus] = useState("Manual payment tracking ready");
  const recordPayment = async () => {
    try {
      await adminApi.createPayment({
        projectId: "seed-project-id",
        totalAmount: 10000,
        paymentStatus: "PAID",
        releaseStatus: "UNPAID"
      });
      setStatus("Payment recorded");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not record payment");
    }
  };

  return (
    <Screen>
      <Header eyebrow="Admin" title="Payment tracking" subtitle="Manual MVP payment records use the configurable INR 10,000 split model." />
      <View style={styles.metrics}>
        <MetricCard label="Commission" value="INR 7.5k" tone="gold" />
        <MetricCard label="Student earnings" value="INR 5k" tone="green" />
      </View>
      <Card>
        <SectionTitle title="Example split" action={<Pill label="INR 10,000" tone="blue" />} />
        {splits.map(([label, amount]) => (
          <View key={label} style={styles.row}>
            <Text style={styles.title}>{label}</Text>
            <Text style={styles.amount}>{amount}</Text>
          </View>
        ))}
        <PrimaryButton label="Record payment" icon="save" onPress={recordPayment} />
        <Text style={styles.amount}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metrics: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  title: { color: colors.ink, fontWeight: "800" },
  amount: { color: colors.green, fontWeight: "900" }
});
