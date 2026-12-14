import { UserRole } from "@crewlio/shared-types";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Card, Field, Header, PrimaryButton, Screen } from "../../src/components/ui";
import { roleLabels } from "../../src/data/mockData";
import { colors, radii, spacing } from "../../src/theme";

const roles = [
  UserRole.STUDENT,
  UserRole.DEVELOPER,
  UserRole.CLIENT,
  UserRole.PARTNER
];

export default function RegisterScreen() {
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [context, setContext] = useState("");

  return (
    <Screen>
      <Header
        eyebrow="Register"
        title="Start with the right Crewlio profile"
        subtitle="The backend register API stores role-specific profile fields for students, developers, clients, and partners."
      />

      <View style={styles.roleGrid}>
        {roles.map((item) => (
          <Pressable
            key={item}
            style={[styles.roleChip, role === item && styles.roleChipActive]}
            onPress={() => setRole(item)}
          >
            <Text style={[styles.roleText, role === item && styles.roleTextActive]}>{roleLabels[item]}</Text>
          </Pressable>
        ))}
      </View>

      <Card>
        <Field label="Full name or owner name" value={name} onChangeText={setName} placeholder="Enter name" />
        <Field label="Phone number" value={phone} onChangeText={setPhone} placeholder="+91..." />
        <Field
          label={role === UserRole.STUDENT ? "College, branch, skills" : "Brand, business, or requirements"}
          value={context}
          onChangeText={setContext}
          multiline
        />
        <PrimaryButton
          label="Continue"
          icon="arrow-right"
          onPress={() => router.replace({ pathname: "/dashboard", params: { role } })}
        />
      </Card>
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
    borderColor: colors.green,
    backgroundColor: colors.greenSoft
  },
  roleText: {
    color: colors.muted,
    fontWeight: "800"
  },
  roleTextActive: {
    color: colors.green
  }
});
