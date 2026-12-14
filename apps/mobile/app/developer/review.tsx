import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { studentTasks } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";
import { developerApi } from "../../src/lib/api";

export default function DeveloperReviewScreen() {
  const [feedback, setFeedback] = useState("Good direction. Fix spacing, test on Android, then resubmit.");
  const [result, setResult] = useState("Waiting for review action");
  const review = async (status: "APPROVED" | "NEEDS_CORRECTION") => {
    try {
      await developerApi.reviewTask("task-1", {
        status,
        feedback,
        pointsAwarded: status === "APPROVED" ? 100 : 0,
        cashAwarded: status === "APPROVED" ? 500 : 0,
        portfolioEligible: status === "APPROVED",
        addToPortfolio: status === "APPROVED"
      });
      setResult(status === "APPROVED" ? "Approved through API" : "Corrections requested through API");
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Review action failed");
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Review"
        title="Student submissions"
        subtitle="Approve, reject, ask corrections, assign rewards, and mark portfolio eligibility."
      />

      {studentTasks.filter((task) => task.status !== "ASSIGNED").map((task) => (
        <Card key={task.id}>
          <View style={styles.row}>
            <Text style={styles.title}>{task.title}</Text>
            <Pill label={task.status} tone={task.status === "APPROVED" ? "green" : "gold"} />
          </View>
          <Text style={styles.body}>{task.feedback}</Text>
        </Card>
      ))}

      <Card>
        <SectionTitle title="Review action" />
        <Field label="Feedback" value={feedback} onChangeText={setFeedback} multiline />
        <View style={styles.buttonRow}>
          <PrimaryButton label="Approve" icon="check" tone="green" onPress={() => review("APPROVED")} />
          <PrimaryButton label="Corrections" icon="edit-3" tone="gold" onPress={() => review("NEEDS_CORRECTION")} />
        </View>
        <Text style={styles.status}>{result}</Text>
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
  buttonRow: {
    gap: spacing.sm
  },
  status: {
    color: colors.green,
    textAlign: "center",
    fontWeight: "800"
  }
});
