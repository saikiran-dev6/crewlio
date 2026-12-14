import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";
import { studentApi, aiApi } from "../../src/lib/api";

export default function SundayReportScreen() {
  const [learned, setLearned] = useState("Responsive sections, mentor feedback, and client-ready copy.");
  const [completed, setCompleted] = useState("Completed restaurant home page corrections.");
  const [problems, setProblems] = useState("Needed help with spacing on small Android screens.");
  const [goal, setGoal] = useState("Add the approved task to portfolio and finish SEO checklist.");
  const [status, setStatus] = useState("Draft");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setIsSubmitting(true);
    try {
      const summary = await aiApi.reportSummary(`${learned}\n${completed}\n${problems}\n${goal}`).catch(() => null);
      await studentApi.weeklyReport({
        weekStartDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
        weekEndDate: new Date().toISOString(),
        learned,
        assignedTask: "Crewlio weekly practical task",
        completedTask: completed,
        problems,
        hoursWorked: 8,
        portfolioUpdated: true,
        nextWeekGoal: goal,
        aiSummary: summary?.output
      });
      setStatus("Submitted with AI summary");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not submit report");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Sunday Report"
        title="Weekly student report"
        subtitle="Reports help developers and admins track progress, blockers, portfolio updates, and next week goals."
      />

      <Card>
        <SectionTitle title="This week" />
        <Field label="What did you learn?" value={learned} onChangeText={setLearned} multiline />
        <Field label="What did you complete?" value={completed} onChangeText={setCompleted} multiline />
        <Field label="Problems faced" value={problems} onChangeText={setProblems} multiline />
        <Field label="Next week goal" value={goal} onChangeText={setGoal} multiline />
        <PrimaryButton label={isSubmitting ? "Submitting..." : "Submit Sunday report"} icon="send" onPress={submit} />
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: {
    color: colors.green,
    fontWeight: "800",
    textAlign: "center"
  }
});
