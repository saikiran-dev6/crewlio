import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { projects } from "../../src/data/mockData";
import { colors, radii, spacing } from "../../src/theme";
import { developerApi } from "../../src/lib/api";

export default function DeveloperProjectsScreen() {
  const [source, setSource] = useState<"DEVELOPER_SIDE" | "PLATFORM_SIDE">("DEVELOPER_SIDE");
  const [title, setTitle] = useState("Local restaurant website");
  const [requirements, setRequirements] = useState("Landing page, menu, WhatsApp button, and Google map.");
  const [status, setStatus] = useState("Project draft");
  const [isSaving, setIsSaving] = useState(false);

  const createProject = async () => {
    setIsSaving(true);
    try {
      await developerApi.createProject({
        title,
        clientName: "Local business owner",
        clientContact: "+91 9000000000",
        businessName: "Local Restaurant",
        source,
        serviceType: "Website Development",
        budget: 10000,
        requirements,
        referenceLinks: []
      });
      setStatus(`${source} project created`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not create project");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Developer"
        title="Client projects"
        subtitle="Projects can come from the developer's own brand pipeline or from the Crewlio platform."
      />

      <Card>
        <SectionTitle title="Add client project" />
        <View style={styles.sourceRow}>
          {(["DEVELOPER_SIDE", "PLATFORM_SIDE"] as const).map((item) => (
            <Pressable
              key={item}
              style={[styles.sourceButton, source === item && styles.sourceActive]}
              onPress={() => setSource(item)}
            >
              <Text style={[styles.sourceText, source === item && styles.sourceTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </View>
        <Field label="Project title" value={title} onChangeText={setTitle} />
        <Field label="Requirements" value={requirements} onChangeText={setRequirements} multiline />
        <PrimaryButton label={isSaving ? "Creating..." : "Create project"} icon="briefcase" onPress={createProject} />
        <Text style={styles.status}>{status}</Text>
      </Card>

      {projects.map((project) => (
        <Card key={project.title}>
          <View style={styles.row}>
            <Text style={styles.title}>{project.title}</Text>
            <Pill label={project.source} tone={project.source === "DEVELOPER_SIDE" ? "purple" : "blue"} />
          </View>
          <Text style={styles.body}>{project.service} - {project.status} - {project.budget}</Text>
          <PrimaryButton label="Create student tasks" icon="plus-square" tone="purple" onPress={() => setStatus("Task assignment panel opened")} />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sourceRow: {
    flexDirection: "row",
    gap: spacing.sm
  },
  sourceButton: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    alignItems: "center"
  },
  sourceActive: {
    borderColor: colors.purple,
    backgroundColor: colors.purpleSoft
  },
  sourceText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800"
  },
  sourceTextActive: {
    color: colors.purple
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    alignItems: "center"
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
  status: {
    color: colors.purple,
    fontWeight: "800",
    textAlign: "center"
  }
});
