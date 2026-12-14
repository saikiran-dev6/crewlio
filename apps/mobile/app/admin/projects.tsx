import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { projects } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";

export default function AdminProjectsScreen() {
  return (
    <Screen>
      <Header eyebrow="Admin" title="Project tracking" subtitle="Monitor developer-side and platform-side projects, tasks, payment status, and client revisions." />
      <Card>
        <SectionTitle title="Projects" />
        {projects.map((project) => (
          <View key={project.title} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{project.title}</Text>
              <Text style={styles.body}>{project.service} - {project.source}</Text>
            </View>
            <Pill label={project.status} tone="blue" />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between", borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  copy: { flex: 1 },
  title: { color: colors.ink, fontWeight: "800" },
  body: { color: colors.muted }
});
