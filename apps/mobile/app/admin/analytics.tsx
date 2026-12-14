import { View } from "react-native";
import { Header, MetricCard, Screen } from "../../src/components/ui";
import { spacing } from "../../src/theme";

export default function AdminAnalyticsScreen() {
  return (
    <Screen>
      <Header eyebrow="Admin" title="Analytics" subtitle="High-level operating metrics across learning, work, rewards, payments, and partner redemptions." />
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.sm }}>
        <MetricCard label="Total students" value="20" tone="blue" />
        <MetricCard label="Active developers" value="5" tone="purple" />
        <MetricCard label="Active projects" value="10" tone="green" />
        <MetricCard label="Pending reviews" value="9" tone="gold" />
        <MetricCard label="Coupons redeemed" value="5" tone="green" />
        <MetricCard label="Reports submitted" value="25" tone="blue" />
      </View>
    </Screen>
  );
}
