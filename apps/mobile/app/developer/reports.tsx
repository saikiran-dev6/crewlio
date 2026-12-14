import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors } from "../../src/theme";
import { developerApi, aiApi } from "../../src/lib/api";

export default function DeveloperReportsScreen() {
  const [topics, setTopics] = useState("Responsive UI, client feedback, task correction workflow.");
  const [progress, setProgress] = useState("3 projects under task review, 8 submissions checked.");
  const [plan, setPlan] = useState("Portfolio writeups and final corrections.");
  const [status, setStatus] = useState("Draft");
  const submit = async () => {
    try {
      const aiSummary = await aiApi.reportSummary(`${topics}\n${progress}\n${plan}`).catch(() => null);
      await developerApi.weeklyReport({
        weekStartDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
        weekEndDate: new Date().toISOString(),
        topicsTaught: topics,
        studentsAttended: 8,
        tasksAssigned: 6,
        tasksCompleted: 3,
        bestPerformingStudents: [],
        studentsNeedingImprovement: [],
        clientProjectProgress: progress,
        nextWeekTeachingPlan: plan,
        aiSummary: aiSummary?.output
      });
      setStatus("Submitted to admin");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not submit mentor report");
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Mentor Report"
        title="Sunday developer report"
        subtitle="Mentors summarize teaching, attendance, task progress, best students, and next week plan."
      />

      <Card>
        <SectionTitle title="Weekly summary" />
        <Field label="Topics taught" value={topics} onChangeText={setTopics} multiline />
        <Field label="Client project progress" value={progress} onChangeText={setProgress} multiline />
        <Field label="Next week teaching plan" value={plan} onChangeText={setPlan} multiline />
        <PrimaryButton label="Submit mentor report" icon="send" tone="purple" onPress={submit} />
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
