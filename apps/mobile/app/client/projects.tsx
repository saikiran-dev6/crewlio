import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { projects } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";

export default function ClientProjectsScreen() {
  const [requirements, setRequirements] = useState("Need landing page, menu, WhatsApp CTA, and revision support.");
  const [status, setStatus] = useState("Requirement draft");

  return (
    <Screen>
      <Header
        eyebrow="Client"
        title="Project requests and status"
        subtitle="Clients can submit requirements, track revisions, and view manual payment status."
      />

      <Card>
        <SectionTitle title="Request project" />
        <Field label="Requirements" value={requirements} onChangeText={setRequirements} multiline />
        <PrimaryButton label="Submit request" icon="send" onPress={() => setStatus("Project request sent to Crewlio")} />
        <Text style={styles.status}>{status}</Text>
      </Card>

      {projects.map((project) => (
        <Card key={project.title}>
          <View style={styles.row}>
            <Text style={styles.title}>{project.title}</Text>
            <Pill label={project.status} tone="blue" />
          </View>
          <Text style={styles.body}>{project.service} - {project.budget}</Text>
          <Text style={styles.payment}>Payment status: tracked manually</Text>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm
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
  payment: {
    color: colors.green,
    fontWeight: "800"
  },
  status: {
    color: colors.blue,
    textAlign: "center",
    fontWeight: "800"
  }
});
