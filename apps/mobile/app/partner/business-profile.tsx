import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";

export default function BusinessProfileScreen() {
  const [business, setBusiness] = useState("Campus Brew");
  const [category, setCategory] = useState("Cafe");
  const [location, setLocation] = useState("Vijayawada");
  const [status, setStatus] = useState("Approved partner");

  return (
    <Screen>
      <Header eyebrow="Partner" title="Business profile" subtitle="Manage owner, category, GST placeholder, location, and promotion details." />
      <Card>
        <SectionTitle title="Business details" />
        <Field label="Business name" value={business} onChangeText={setBusiness} />
        <Field label="Category" value={category} onChangeText={setCategory} />
        <Field label="Location" value={location} onChangeText={setLocation} />
        <PrimaryButton label="Save business profile" icon="save" tone="green" onPress={() => setStatus("Business profile saved")} />
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { color: colors.green, textAlign: "center", fontWeight: "800" }
});
