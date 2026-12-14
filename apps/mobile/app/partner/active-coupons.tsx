import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { coupons } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";

export default function ActiveCouponsScreen() {
  return (
    <Screen>
      <Header eyebrow="Partner" title="Active coupons" subtitle="Approved offers visible in student coupon wallets." />
      <Card>
        <SectionTitle title="Live offers" />
        {coupons.map((coupon) => (
          <View key={coupon.title} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{coupon.title}</Text>
              <Text style={styles.body}>{coupon.partner} - expires in {coupon.expires}</Text>
            </View>
            <Pill label={`${coupon.points} pts`} tone="green" />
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
