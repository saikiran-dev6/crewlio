import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const classes = [
  ["Monday", "Skill teaching", "9:00 PM"],
  ["Tuesday", "Practical demo", "9:00 PM"],
  ["Wednesday", "Task assignment", "9:00 PM"],
  ["Thursday", "Doubt clearing", "9:00 PM"],
  ["Friday", "Work improvement", "9:00 PM"],
  ["Saturday", "Final corrections", "9:00 PM"],
  ["Sunday", "Report review", "8:00 PM"]
];

export default function StudentNightClassesScreen() {
  return (
    <Screen>
      <Header eyebrow="Night classes" title="Weekly mentor rhythm" subtitle="Attend, practice, correct, and submit Sunday reports." />
      <Card>
        <SectionTitle title="Schedule" />
        {classes.map(([day, topic, time], index) => (
          <View key={day} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{day}</Text>
              <Text style={styles.body}>{topic}</Text>
            </View>
            <Pill label={time} tone={index < 2 ? "green" : "blue"} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.xs
  },
  copy: {
    flex: 1
  },
  title: {
    color: colors.ink,
    fontWeight: "800"
  },
  body: {
    color: colors.muted
  }
});
