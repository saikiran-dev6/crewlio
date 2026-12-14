import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";

export default function DeveloperProfileSettingsScreen() {
  const [time, setTime] = useState("9:00 PM - 10:30 PM");
  const [capacity, setCapacity] = useState("12 students");
  const [payment, setPayment] = useState("developer1@upi");
  const [status, setStatus] = useState("Settings ready");

  return (
    <Screen>
      <Header eyebrow="Settings" title="Developer profile settings" subtitle="Manage teaching time, mentor capacity, verification fields, and payment placeholder." />
      <Card>
        <SectionTitle title="Availability" />
        <Field label="Teaching time" value={time} onChangeText={setTime} />
        <Field label="Student capacity" value={capacity} onChangeText={setCapacity} />
        <Field label="UPI/payment placeholder" value={payment} onChangeText={setPayment} />
        <PrimaryButton label="Save settings" icon="save" tone="purple" onPress={() => setStatus("Developer settings saved")} />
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
