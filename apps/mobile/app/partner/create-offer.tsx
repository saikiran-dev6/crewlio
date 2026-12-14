import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";
import { partnerApi } from "../../src/lib/api";

export default function CreateOfferScreen() {
  const [title, setTitle] = useState("Free cold coffee upgrade");
  const [rules, setRules] = useState("120 points, minimum bill INR 199, valid for 30 days.");
  const [status, setStatus] = useState("Draft offer");
  const submit = async () => {
    try {
      await partnerApi.createOffer({
        title,
        category: "Cafe",
        discountType: "AMOUNT",
        discountValue: 50,
        minBillAmount: 199,
        requiredPoints: 120,
        expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        usageLimit: 100
      });
      setStatus("Offer submitted to admin");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not create offer");
    }
  };

  return (
    <Screen>
      <Header eyebrow="Partner" title="Create coupon offer" subtitle="Partner offers go to admin approval before students can redeem them." />
      <Card>
        <SectionTitle title="Offer details" />
        <Field label="Coupon title" value={title} onChangeText={setTitle} />
        <Field label="Discount and rules" value={rules} onChangeText={setRules} multiline />
        <PrimaryButton label="Submit for approval" icon="send" tone="green" onPress={submit} />
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: {
    color: colors.green,
    textAlign: "center",
    fontWeight: "800"
  }
});
