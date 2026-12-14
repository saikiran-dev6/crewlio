import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";
import { aiApi, studentApi } from "../../src/lib/api";

export default function PortfolioScreen() {
  const [rough, setRough] = useState("I made home page for restaurant website using html css.");
  const [polished, setPolished] = useState("Designed a responsive restaurant website home page using HTML and CSS.");
  const [status, setStatus] = useState("Editable before saving");

  const improve = async () => {
    try {
      const result = await aiApi.portfolioDescription(rough);
      setPolished(result.output);
      setStatus(result.usedMock ? "Mock AI suggestion loaded" : "AI suggestion loaded");
    } catch {
      setPolished("Designed a responsive restaurant website home page using HTML and CSS, including hero section, menu layout, and contact button.");
      setStatus("Offline mock suggestion loaded");
    }
  };

  const save = async () => {
    try {
      await studentApi.portfolioItem({
        title: "Restaurant website home page",
        description: polished,
        itemType: "REAL_CLIENT_TASK",
        projectName: "Spice Street Website",
        skillTags: ["Website Development"],
        proofLink: "https://github.com/student/restaurant-home"
      });
      setStatus("Portfolio item saved");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save portfolio item");
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Portfolio"
        title="Build verified career proof"
        subtitle="Add approved real work, certificates, mentor feedback, GitHub, LinkedIn, and resume placeholders."
      />

      <Card>
        <View style={styles.row}>
          <SectionTitle title="Completion" />
          <Pill label="68%" tone="gold" />
        </View>
        {["About me", "Skills", "Mini projects", "Real client tasks", "Certificates", "Mentor feedback"].map((item) => (
          <View key={item} style={styles.item}>
            <Text style={styles.body}>{item}</Text>
            <Pill label="Saved" tone="green" />
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle title="AI portfolio helper" />
        <Field label="Rough work description" value={rough} onChangeText={setRough} multiline />
        <PrimaryButton
          label="Improve description"
          icon="zap"
          tone="purple"
          onPress={improve}
        />
        <Text style={styles.output}>{polished}</Text>
        <PrimaryButton label="Save portfolio item" icon="save" tone="green" onPress={save} />
        <Text style={styles.output}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  item: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm
  },
  body: {
    color: colors.ink,
    fontWeight: "700"
  },
  output: {
    color: colors.ink,
    lineHeight: 21,
    fontWeight: "700"
  }
});
