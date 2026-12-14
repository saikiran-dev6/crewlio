import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";
import { developerApi } from "../../src/lib/api";

export default function DeveloperNightClassesScreen() {
  const [topic, setTopic] = useState("Wednesday night task assignment");
  const [meeting, setMeeting] = useState("https://meet.crewlio.in/night-lab");
  const [status, setStatus] = useState("Scheduled");
  const createClass = async () => {
    try {
      await developerApi.createNightClass({
        title: topic,
        topic,
        date: new Date().toISOString(),
        startTime: "21:00",
        endTime: "22:30",
        meetingLink: meeting,
        description: "Crewlio night class"
      });
      setStatus("Night class scheduled with attendance tracking");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not schedule class");
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Night Classes"
        title="Teach, demo, assign, correct"
        subtitle="Crewlio's weekly rhythm keeps learning connected to real project output."
      />

      <Card>
        <SectionTitle title="Suggested week" />
        {["Monday teaching", "Tuesday practical demo", "Wednesday task assignment", "Thursday doubts", "Friday improvement", "Saturday final corrections", "Sunday report review"].map((item) => (
          <View key={item} style={styles.row}>
            <Text style={styles.body}>{item}</Text>
            <Pill label="Night" tone="blue" />
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle title="Create class" />
        <Field label="Topic" value={topic} onChangeText={setTopic} />
        <Field label="Meeting link" value={meeting} onChangeText={setMeeting} />
        <PrimaryButton label="Schedule class" icon="calendar" onPress={createClass} />
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm
  },
  body: {
    color: colors.ink,
    fontWeight: "700"
  },
  status: {
    color: colors.blue,
    textAlign: "center",
    fontWeight: "800"
  }
});
