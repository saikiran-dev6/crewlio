import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const notifications = [
  ["New task assigned", "Restaurant homepage hero is ready.", "TASK"],
  ["Sunday report reminder", "Submit before tonight.", "REPORT"],
  ["Coupon earned", "Cafe offer unlocked.", "COUPON"],
  ["Payment released", "Approved task reward is marked released.", "PAYMENT"]
];

export default function NotificationsScreen() {
  return (
    <Screen>
      <Header eyebrow="Notifications" title="In-app updates" subtitle="Task, class, report, coupon, payment, and approval notifications." />
      <Card>
        <SectionTitle title="Latest" />
        {notifications.map(([title, message, type]) => (
          <View key={title} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.body}>{message}</Text>
            </View>
            <Pill label={type} tone="blue" />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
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
