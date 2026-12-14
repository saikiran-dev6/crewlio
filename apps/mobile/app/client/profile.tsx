import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";

export default function ClientProfileScreen() {
  const [business, setBusiness] = useState("Spice Street Restaurant");
  const [contact, setContact] = useState("+91 9700000000");
  const [requirements, setRequirements] = useState("Website, posters, SEO, and revision workflow.");
  const [status, setStatus] = useState("Client profile ready");

  return (
    <Screen>
      <Header eyebrow="Client" title="Business profile" subtitle="Client requirements and contact details help mentors scope student-safe tasks." />
      <Card>
        <SectionTitle title="Profile" />
        <Field label="Business name" value={business} onChangeText={setBusiness} />
        <Field label="Contact" value={contact} onChangeText={setContact} />
        <Field label="Requirements" value={requirements} onChangeText={setRequirements} multiline />
        <PrimaryButton label="Save profile" icon="save" onPress={() => setStatus("Client profile saved")} />
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { color: colors.blue, textAlign: "center", fontWeight: "800" }
});
