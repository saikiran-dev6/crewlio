import { Feather } from "@expo/vector-icons";
import { ReactNode } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle
} from "react-native";
import { colors, radii, shadows, spacing } from "../theme";

type Tone = "blue" | "purple" | "green" | "gold" | "neutral";

const toneMap: Record<Tone, { bg: string; fg: string }> = {
  blue: { bg: colors.blueSoft, fg: colors.blue },
  purple: { bg: colors.purpleSoft, fg: colors.purple },
  green: { bg: colors.greenSoft, fg: colors.green },
  gold: { bg: colors.goldSoft, fg: colors.gold },
  neutral: { bg: "#f3f4f6", fg: colors.ink }
};

export function Screen({ children, padded = true }: { children: ReactNode; padded?: boolean }) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, !padded && styles.noPad]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Header({
  eyebrow,
  title,
  subtitle
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.header}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function MetricCard({
  label,
  value,
  tone = "neutral"
}: {
  label: string;
  value: string;
  tone?: Tone;
}) {
  return (
    <View style={[styles.metric, { backgroundColor: toneMap[tone].bg }]}>
      <Text style={[styles.metricValue, { color: toneMap[tone].fg }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

export function Pill({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  return (
    <View style={[styles.pill, { backgroundColor: toneMap[tone].bg }]}>
      <Text style={[styles.pillText, { color: toneMap[tone].fg }]}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  icon,
  onPress,
  tone = "blue"
}: {
  label: string;
  icon?: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  tone?: "blue" | "green" | "purple" | "gold";
}) {
  const backgroundColor = {
    blue: colors.blue,
    green: colors.green,
    purple: colors.purple,
    gold: colors.gold
  }[tone];

  return (
    <Pressable style={[styles.button, { backgroundColor }]} onPress={onPress}>
      {icon ? <Feather name={icon} size={18} color="#fff" /> : null}
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  tone = "blue"
}: {
  icon: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  tone?: Tone;
}) {
  return (
    <Pressable style={[styles.iconButton, { backgroundColor: toneMap[tone].bg }]} onPress={onPress}>
      <Feather name={icon} size={20} color={toneMap[tone].fg} />
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  multiline
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  multiline?: boolean;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputTall]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9ca3af"
        secureTextEntry={secureTextEntry}
        multiline={multiline}
      />
    </View>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action}
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <Card>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  scroll: {
    flex: 1
  },
  content: {
    padding: spacing.md,
    paddingBottom: 40,
    gap: spacing.md
  },
  noPad: {
    padding: 0
  },
  header: {
    gap: spacing.xs
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  title: {
    color: colors.ink,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800"
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.card
  },
  metric: {
    width: "48%",
    minHeight: 86,
    borderRadius: radii.md,
    padding: spacing.md,
    justifyContent: "center"
  },
  metricValue: {
    fontSize: 22,
    fontWeight: "800"
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4
  },
  pill: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  pillText: {
    fontSize: 12,
    fontWeight: "700"
  },
  button: {
    minHeight: 48,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.sm
  },
  buttonText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 15
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center"
  },
  fieldWrap: {
    gap: 7
  },
  fieldLabel: {
    color: colors.ink,
    fontWeight: "700",
    fontSize: 13
  },
  input: {
    minHeight: 48,
    borderRadius: radii.md,
    borderColor: colors.border,
    borderWidth: 1,
    backgroundColor: "#fff",
    paddingHorizontal: spacing.md,
    color: colors.ink,
    fontSize: 15
  },
  inputTall: {
    minHeight: 112,
    textAlignVertical: "top",
    paddingTop: spacing.md
  },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800"
  },
  emptyTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800"
  },
  emptyBody: {
    color: colors.muted,
    lineHeight: 20
  }
});
