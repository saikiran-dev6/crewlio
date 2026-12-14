import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { coupons } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";
import { adminApi } from "../../src/lib/api";
import { useState } from "react";

export default function AdminCouponsScreen() {
  const [status, setStatus] = useState("Coupon approval queue ready");
  const approve = async () => {
    try {
      await adminApi.updateCouponStatus("seed-coupon-id", "ACTIVE");
      setStatus("Coupon approved");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not approve coupon");
    }
  };

  return (
    <Screen>
      <Header eyebrow="Admin" title="Coupon management" subtitle="Approve partner offers, track active coupons, and monitor redemption history." />
      <Card>
        <SectionTitle title="Partner offers" />
        {coupons.map((coupon) => (
          <View key={coupon.title} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{coupon.title}</Text>
              <Text style={styles.body}>{coupon.partner} - {coupon.category}</Text>
            </View>
            <Pill label="ACTIVE" tone="green" />
          </View>
        ))}
        <PrimaryButton label="Approve pending offer" icon="check" tone="green" onPress={approve} />
        <Text style={styles.body}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between", borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  copy: { flex: 1 },
  title: { color: colors.ink, fontWeight: "800" },
  body: { color: colors.muted }
});
