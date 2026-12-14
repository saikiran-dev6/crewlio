import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

export default function TaskDetailsScreen() {
  return (
    <Screen>
      <Header eyebrow="Task Details" title="Restaurant homepage hero" subtitle="Understand the task, reward, deadline, and mentor feedback before submitting." />
      <Card>
        <SectionTitle title="Scope" action={<Pill label="NEEDS_CORRECTION" tone="gold" />} />
        <Text style={styles.body}>Build a responsive hero section, menu preview, and WhatsApp contact button for the restaurant client.</Text>
        <View style={styles.row}>
          <Pill label="100 pts" tone="green" />
          <Pill label="INR 500" tone="blue" />
          <Pill label="Portfolio eligible" tone="purple" />
        </View>
        <PrimaryButton label="Submit work" icon="upload" onPress={() => undefined} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    color: colors.ink,
    lineHeight: 22
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  }
});
