import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const complaints = [
  ["Payment release clarification", "IN_REVIEW"],
  ["Coupon verification delay", "OPEN"],
  ["Task feedback dispute", "RESOLVED"]
];

export default function AdminComplaintsScreen() {
  return (
    <Screen>
      <Header eyebrow="Admin" title="Complaints and disputes" subtitle="Crewlio keeps admin oversight for student safety, client delivery, and reward fairness." />
      <Card>
        <SectionTitle title="Complaint queue" />
        {complaints.map(([title, status]) => (
          <View key={title} style={styles.row}>
            <Text style={styles.title}>{title}</Text>
            <Pill label={status} tone={status === "RESOLVED" ? "green" : "gold"} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between", borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  title: { flex: 1, color: colors.ink, fontWeight: "800" }
});
