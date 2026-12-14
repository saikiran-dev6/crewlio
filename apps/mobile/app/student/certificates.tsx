import { StyleSheet, Text, View } from "react-native";
import { Card, Header, Pill, Screen, SectionTitle } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";

const certificates = [
  ["Responsive Web Basics", "Crewlio Mentor Verified"],
  ["SEO Mini Project", "RankNest SEO"],
  ["Client Task Contributor", "Crewlio Verified Badge"]
];

export default function CertificatesScreen() {
  return (
    <Screen>
      <Header eyebrow="Certificates" title="Verified learning evidence" subtitle="Certificates and badges can appear inside the student portfolio." />
      <Card>
        <SectionTitle title="Certificates" />
        {certificates.map(([title, issuer]) => (
          <View key={title} style={styles.row}>
            <View style={styles.copy}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.body}>{issuer}</Text>
            </View>
            <Pill label="Verified" tone="green" />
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
