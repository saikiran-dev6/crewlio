import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Card, PrimaryButton, Screen } from "../src/components/ui";
import { colors, spacing } from "../src/theme";

export default function SplashScreen() {
  return (
    <Screen>
      <View style={styles.brandBlock}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>C</Text>
        </View>
        <Text style={styles.brand}>Crewlio</Text>
        <Text style={styles.tagline}>Learn. Work. Earn. Enjoy.</Text>
      </View>

      <Card>
        <View style={styles.row}>
          <Feather name="moon" size={22} color={colors.blue} />
          <Text style={styles.cardTitle}>Night learning, real project work, and rewards for B.Tech students.</Text>
        </View>
        <View style={styles.signalRow}>
          <View style={[styles.signal, { backgroundColor: colors.blue }]} />
          <View style={[styles.signal, { backgroundColor: colors.purple }]} />
          <View style={[styles.signal, { backgroundColor: colors.green }]} />
          <View style={[styles.signal, { backgroundColor: colors.gold }]} />
        </View>
      </Card>

      <PrimaryButton label="Get started" icon="arrow-right" onPress={() => router.push("/onboarding")} />
      <PrimaryButton label="Login" icon="log-in" tone="purple" onPress={() => router.push("/auth/login")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandBlock: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center"
  },
  logoText: {
    color: "#fff",
    fontSize: 44,
    fontWeight: "900"
  },
  brand: {
    color: colors.ink,
    fontSize: 40,
    fontWeight: "900"
  },
  tagline: {
    color: colors.muted,
    fontSize: 17,
    fontWeight: "700"
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "center"
  },
  cardTitle: {
    flex: 1,
    color: colors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700"
  },
  signalRow: {
    flexDirection: "row",
    gap: 8
  },
  signal: {
    flex: 1,
    height: 5,
    borderRadius: 4
  }
});
