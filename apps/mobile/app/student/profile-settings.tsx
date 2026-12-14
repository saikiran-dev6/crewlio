import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";

export default function StudentProfileSettingsScreen() {
  const [college, setCollege] = useState("Andhra Pradesh Institute of Technology");
  const [branch, setBranch] = useState("CSE");
  const [links, setLinks] = useState("GitHub, LinkedIn, portfolio, UPI placeholder");
  const [status, setStatus] = useState("Profile ready");

  return (
    <Screen>
      <Header eyebrow="Settings" title="Student profile" subtitle="Keep college, branch, skills, links, language, and payment placeholder updated." />
      <Card>
        <SectionTitle title="Profile details" />
        <Field label="College" value={college} onChangeText={setCollege} />
        <Field label="Branch" value={branch} onChangeText={setBranch} />
        <Field label="Links and payment details" value={links} onChangeText={setLinks} multiline />
        <PrimaryButton label="Save profile" icon="save" onPress={() => setStatus("Student profile saved")} />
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
