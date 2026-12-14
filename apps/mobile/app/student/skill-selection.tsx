import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors, radii, spacing } from "../../src/theme";

const skills = ["Website Development", "Poster Design", "Video Editing", "SEO", "Content Writing", "UI/UX Design", "Logo Design", "Social Media Marketing"];

export default function SkillSelectionScreen() {
  const [selected, setSelected] = useState(["Website Development", "SEO"]);

  const toggle = (skill: string) => {
    setSelected((current) =>
      current.includes(skill) ? current.filter((item) => item !== skill) : [...current, skill]
    );
  };

  return (
    <Screen>
      <Header eyebrow="Student" title="Skill selection" subtitle="Choose practical tracks for night classes, roadmap, tasks, and portfolio growth." />
      <Card>
        <SectionTitle title="Initial Crewlio services" action={<Pill label={`${selected.length} selected`} tone="blue" />} />
        <View style={styles.grid}>
          {skills.map((skill) => {
            const active = selected.includes(skill);
            return (
              <Pressable key={skill} style={[styles.skill, active && styles.skillActive]} onPress={() => toggle(skill)}>
                <Text style={[styles.skillText, active && styles.skillTextActive]}>{skill}</Text>
              </Pressable>
            );
          })}
        </View>
        <PrimaryButton label="Save skills" icon="check" onPress={() => undefined} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  skill: {
    width: "48%",
    minHeight: 56,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    padding: spacing.sm,
    backgroundColor: colors.surface
  },
  skillActive: {
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue
  },
  skillText: {
    color: colors.muted,
    fontWeight: "800"
  },
  skillTextActive: {
    color: colors.blue
  }
});
