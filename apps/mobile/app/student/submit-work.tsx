import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";

export default function SubmitWorkScreen() {
  const [link, setLink] = useState("https://github.com/student/client-task");
  const [notes, setNotes] = useState("Submitted final correction proof.");
  const [status, setStatus] = useState("Draft");

  return (
    <Screen>
      <Header eyebrow="Submit Work" title="Send task proof to mentor" subtitle="Developer review is required before approval, rewards, client delivery, and portfolio badge." />
      <Card>
        <SectionTitle title="Submission" />
        <Field label="Work link or file placeholder" value={link} onChangeText={setLink} />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
        <PrimaryButton label="Submit" icon="send" onPress={() => setStatus("Submitted for developer review")} />
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: {
    color: colors.blue,
    textAlign: "center",
    fontWeight: "800"
  }
});
