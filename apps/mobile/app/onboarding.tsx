import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Card, Header, PrimaryButton, Screen } from "../src/components/ui";
import { onboarding } from "../src/data/mockData";
import { colors, spacing } from "../src/theme";

const icons: Array<keyof typeof Feather.glyphMap> = ["book-open", "briefcase", "award", "user-check"];

export default function OnboardingScreen() {
  return (
    <Screen>
      <Header
        eyebrow="Crewlio"
        title="A practical path from learning to verified work."
        subtitle="Built around students, real freelancers, clients, coupon partners, and admin oversight."
      />

      {onboarding.map((item, index) => (
        <Card key={item.title}>
          <View style={styles.row}>
            <View style={styles.iconWrap}>
              <Feather name={icons[index]} size={22} color={colors.blue} />
            </View>
            <View style={styles.copy}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.body}>{item.body}</Text>
            </View>
          </View>
        </Card>
      ))}

      <PrimaryButton label="Choose role" icon="users" onPress={() => router.push("/auth/login")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "center"
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.blueSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  copy: {
    flex: 1,
    gap: 4
  },
  title: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800"
  },
  body: {
    color: colors.muted,
    lineHeight: 20
  }
});
