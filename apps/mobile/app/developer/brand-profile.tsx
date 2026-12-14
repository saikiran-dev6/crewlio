import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";

export default function DeveloperBrandProfileScreen() {
  const [brand, setBrand] = useState("PixelForge Web Studio");
  const [services, setServices] = useState("Website Development, UI/UX Design, SEO");
  const [links, setLinks] = useState("Instagram, YouTube, WhatsApp, website, portfolio links");
  const [status, setStatus] = useState("Verified mentor profile");

  return (
    <Screen>
      <Header eyebrow="Brand Profile" title="Developer freelancer identity" subtitle="Crewlio mentors bring real client pipelines from their own brands, referrals, and local networks." />
      <Card>
        <SectionTitle title="Brand details" />
        <Field label="Brand name" value={brand} onChangeText={setBrand} />
        <Field label="Services" value={services} onChangeText={setServices} multiline />
        <Field label="Promotion links" value={links} onChangeText={setLinks} multiline />
        <PrimaryButton label="Save brand profile" icon="save" tone="purple" onPress={() => setStatus("Brand profile saved")} />
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: {
    color: colors.purple,
    textAlign: "center",
    fontWeight: "800"
  }
});
