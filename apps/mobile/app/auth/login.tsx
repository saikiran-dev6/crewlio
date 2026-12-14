import { UserRole } from "@crewlio/shared-types";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen } from "../../src/components/ui";
import { login } from "../../src/lib/api";
import { roleEmails, roleLabels } from "../../src/data/mockData";
import { colors, radii, spacing } from "../../src/theme";

const roles = [
  UserRole.STUDENT,
  UserRole.DEVELOPER,
  UserRole.CLIENT,
  UserRole.PARTNER,
  UserRole.ADMIN
];

export default function LoginScreen() {
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  const [email, setEmail] = useState(roleEmails[UserRole.STUDENT]);
  const [password, setPassword] = useState("Crewlio@123");
  const [status, setStatus] = useState("Demo mode works even before the API is running.");

  const roleDescription = useMemo(() => {
    return {
      [UserRole.STUDENT]: "Student learning, tasks, points, portfolio, and coupons.",
      [UserRole.DEVELOPER]: "Mentor classes, client projects, task reviews, and earnings.",
      [UserRole.CLIENT]: "Project tracking, requirements, revisions, and payment status.",
      [UserRole.PARTNER]: "Offers, coupon verification, visits, and business profile.",
      [UserRole.ADMIN]: "Approvals, reports, payments, coupons, and analytics."
    }[role];
  }, [role]);

  const selectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setEmail(roleEmails[nextRole]);
  };

  const submit = async () => {
    try {
      const session = await login({ email, password, role });
      setStatus("Connected to Crewlio API.");
      if (Object.values(UserRole).includes(session.user.role as UserRole)) {
        router.replace({ pathname: "/dashboard", params: { role: session.user.role } });
        return;
      }
    } catch {
      setStatus("Using local Crewlio demo data.");
    }

    router.replace({ pathname: "/dashboard", params: { role } });
  };

  return (
    <Screen>
      <Header eyebrow="Login" title="Open your role dashboard" subtitle={roleDescription} />

      <View style={styles.roleGrid}>
        {roles.map((item) => (
          <Pressable
            key={item}
            style={[styles.roleChip, role === item && styles.roleChipActive]}
            onPress={() => selectRole(item)}
          >
            <Text style={[styles.roleText, role === item && styles.roleTextActive]}>{roleLabels[item]}</Text>
          </Pressable>
        ))}
      </View>

      <Card>
        <Field label="Email" value={email} onChangeText={setEmail} />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <PrimaryButton label="Login" icon="log-in" onPress={submit} />
      </Card>

      <Text style={styles.status}>{status}</Text>
      <PrimaryButton label="Create account" icon="user-plus" tone="green" onPress={() => router.push("/auth/register")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  roleChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface
  },
  roleChipActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blueSoft
  },
  roleText: {
    color: colors.muted,
    fontWeight: "800"
  },
  roleTextActive: {
    color: colors.blue
  },
  status: {
    color: colors.muted,
    textAlign: "center",
    lineHeight: 20
  }
});
