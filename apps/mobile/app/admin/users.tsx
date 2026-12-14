import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, PrimaryButton, Screen, SectionTitle } from "../../src/components/ui";
import { adminUsers, projects } from "../../src/data/mockData";
import { colors, spacing } from "../../src/theme";
import { adminApi } from "../../src/lib/api";

export default function AdminUsersScreen() {
  const [status, setStatus] = useState("Operations queue ready");
  const approve = async () => {
    try {
      await adminApi.approveUser("seed-user-id", "APPROVED");
      setStatus("Selected account approved");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not approve account");
    }
  };

  return (
    <Screen>
      <Header
        eyebrow="Admin"
        title="Users, reports, coupons, and payments"
        subtitle="Approve users, monitor projects, review reports, track manual payments, and handle disputes."
      />

      <Card>
        <SectionTitle title="User approvals" />
        {adminUsers.map((user) => (
          <View key={user.name} style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.title}>{user.name}</Text>
              <Text style={styles.body}>{user.role}</Text>
            </View>
            <Pill label={user.status} tone={user.status === "APPROVED" ? "green" : "gold"} />
          </View>
        ))}
        <PrimaryButton label="Approve selected" icon="user-check" onPress={approve} />
      </Card>

      <Card>
        <SectionTitle title="Project and payment tracking" />
        {projects.map((project) => (
          <View key={project.title} style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.title}>{project.title}</Text>
              <Text style={styles.body}>{project.source} - {project.status}</Text>
            </View>
            <Pill label={project.budget} tone="blue" />
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle title="Reports and disputes" />
        <Text style={styles.body}>20 student reports, 5 developer reports, 2 complaints, 15 active coupons.</Text>
        <Text style={styles.status}>{status}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.xs
  },
  flex: {
    flex: 1
  },
  title: {
    color: colors.ink,
    fontWeight: "800"
  },
  body: {
    color: colors.muted,
    lineHeight: 20
  },
  status: {
    color: colors.blue,
    textAlign: "center",
    fontWeight: "800"
  }
});
