import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { coupons } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";
import { partnerApi } from "../../src/lib/api";

export default function PartnerVerifyCouponScreen() {
  const [code, setCode] = useState("CRW-BIR-4821");
  const [result, setResult] = useState("Waiting for code scan or entry");
  const verify = async () => {
    try {
      await partnerApi.verifyCoupon({ code, billAmount: 250, notes: "Verified in mobile app" });
      setResult(`${code} redeemed successfully`);
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Could not verify coupon");
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Partner"
        title="Verify coupon"
        subtitle="Partner verification marks the generated code as redeemed and stores redemption history."
      />

      <Card>
        <SectionTitle title="Code verification" />
        <Field label="Coupon code" value={code} onChangeText={setCode} />
        <PrimaryButton label="Verify redemption" icon="check-circle" tone="green" onPress={verify} />
        <Text style={styles.status}>{result}</Text>
      </Card>

      <Card>
        <SectionTitle title="Active offers" />
        {coupons.map((coupon) => (
          <View key={coupon.title} style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.title}>{coupon.title}</Text>
              <Text style={styles.body}>{coupon.partner} - {coupon.category}</Text>
            </View>
            <Pill label={`${coupon.points} pts`} tone="gold" />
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
  flex: {
    flex: 1
  },
  title: {
    color: colors.ink,
    fontWeight: "800"
  },
  body: {
    color: colors.muted,
    lineHeight: 20
  },
  status: {
    color: colors.green,
    textAlign: "center",
    fontWeight: "800"
  }
});
