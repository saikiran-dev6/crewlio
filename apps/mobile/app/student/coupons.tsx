import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, PrimaryButton, Screen } from "../../src/components/ui";
import { coupons } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";
import { studentApi } from "../../src/lib/api";

export default function CouponWalletScreen() {
  const [code, setCode] = useState("No code generated yet");

  return (
    <Screen>
      <Header
        eyebrow="Coupons"
        title="Points wallet and coupon rewards"
        subtitle="Use earned points for student-friendly partner offers. Codes become single-use after partner verification."
      />

      <Card>
        <View style={styles.row}>
          <Text style={styles.balance}>520 pts</Text>
          <Pill label="Available" tone="green" />
        </View>
      </Card>

      {coupons.map((coupon) => (
        <Card key={coupon.title}>
          <View style={styles.row}>
            <Text style={styles.title}>{coupon.title}</Text>
            <Pill label={`${coupon.points} pts`} tone="gold" />
          </View>
          <Text style={styles.body}>{coupon.partner} - {coupon.category} - expires in {coupon.expires}</Text>
          <PrimaryButton
            label="Generate code"
            icon="gift"
            tone="green"
            onPress={async () => {
              try {
                await studentApi.redeemCoupon(coupon.title);
                setCode(`Redeemed through API for ${coupon.partner}`);
              } catch {
                setCode(`CRW-${coupon.partner.slice(0, 3).toUpperCase()}-4821`);
              }
            }}
          />
        </Card>
      ))}

      <Card>
        <Text style={styles.title}>Generated code</Text>
        <Text style={styles.code}>{code}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    alignItems: "center"
  },
  balance: {
    color: colors.green,
    fontSize: 30,
    fontWeight: "900"
  },
  title: {
    flex: 1,
    color: colors.ink,
    fontWeight: "800",
    fontSize: 16
  },
  body: {
    color: colors.muted,
    lineHeight: 20
  },
  code: {
    color: colors.blue,
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 0,
    textAlign: "center"
  }
});
