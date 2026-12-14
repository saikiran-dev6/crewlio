import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { studentTasks } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";
import { studentApi } from "../../src/lib/api";

export default function StudentTasksScreen() {
  const [submissionLink, setSubmissionLink] = useState("https://github.com/student/restaurant-home");
  const [notes, setNotes] = useState("Improved mobile layout and added contact CTA.");
  const [status, setStatus] = useState("Ready to submit");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setIsSubmitting(true);
    try {
      await studentApi.submitTask("task-1", { submissionLink, notes });
      setStatus("Submitted to developer review");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not submit. Demo data is still visible.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Student"
        title="Assigned tasks"
        subtitle="Submit work, review mentor feedback, and resubmit corrections when needed."
      />

      {studentTasks.map((task) => (
        <Card key={task.id}>
          <View style={styles.row}>
            <Text style={styles.title}>{task.title}</Text>
            <Pill label={task.status} tone={task.status === "APPROVED" ? "green" : "gold"} />
          </View>
          <Text style={styles.body}>{task.project}</Text>
          <Text style={styles.reward}>{task.reward}</Text>
          <Text style={styles.body}>{task.feedback}</Text>
        </Card>
      ))}

      <Card>
        <SectionTitle title="Submit work" />
        <Field label="Submission link or file URL" value={submissionLink} onChangeText={setSubmissionLink} />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
        <PrimaryButton label={isSubmitting ? "Submitting..." : "Submit for review"} icon="upload" onPress={submit} />
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between"
  },
  title: {
    flex: 1,
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800"
  },
  body: {
    color: colors.muted,
    lineHeight: 20
  },
  reward: {
    color: colors.green,
    fontWeight: "800"
  },
  status: {
    color: colors.blue,
    fontWeight: "800",
    textAlign: "center"
  }
});
