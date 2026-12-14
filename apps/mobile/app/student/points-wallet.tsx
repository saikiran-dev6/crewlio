import { StyleSheet, Text, View } from "react-native";
import { Card, Header, MetricCard, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const transactions = [
  ["Approved real project task", "+100", "green"],
  ["Sunday report submitted", "+15", "green"],
  ["Portfolio update", "+20", "green"],
  ["Redeemed cafe coupon", "-120", "gold"]
] as const;

export default function PointsWalletScreen() {
  return (
    <Screen>
      <Header eyebrow="Wallet" title="Points and earnings" subtitle="Track earned points, redeemed points, and approved task cash rewards." />
      <View style={styles.metrics}>
        <MetricCard label="Current balance" value="520" tone="green" />
        <MetricCard label="Total redeemed" value="150" tone="gold" />
        <MetricCard label="Cash rewards" value="INR 1,500" tone="blue" />
        <MetricCard label="Portfolio rewards" value="3 badges" tone="purple" />
      </View>
      <Card>
        <SectionTitle title="Transactions" />
        {transactions.map(([reason, points, tone]) => (
          <View key={reason} style={styles.row}>
            <Text style={styles.body}>{reason}</Text>
            <Pill label={points} tone={tone} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: spacing.sm
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    alignItems: "center"
  },
  body: {
    flex: 1,
    color: colors.ink,
    fontWeight: "700"
  }
});
