import { Feather } from "@expo/vector-icons";
import { UserRole } from "@crewlio/shared-types";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  Card,
  Header,
  IconButton,
  MetricCard,
  Pill,
  PrimaryButton,
  Screen,
  SectionTitle
} from "../src/components/ui";
import { coupons, dashboardCopy, projects, roleLabels, studentTasks } from "../src/data/mockData";
import { colors, radii, spacing } from "../src/theme";

type Tone = "blue" | "purple" | "green" | "gold" | "neutral";

const studentTabs = [
  { key: "home", label: "Home", icon: "home" },
  { key: "learn", label: "Learn", icon: "book-open" },
  { key: "tasks", label: "Tasks", icon: "check-square" },
  { key: "portfolio", label: "Portfolio", icon: "briefcase" },
  { key: "coupons", label: "Coupons", icon: "gift" }
] as const;

function parseRole(value: unknown): UserRole {
  const role = Array.isArray(value) ? value[0] : value;
  if (Object.values(UserRole).includes(role as UserRole)) {
    return role as UserRole;
  }
  return UserRole.STUDENT;
}

function MetricGrid({ role }: { role: UserRole }) {
  const metrics = dashboardCopy[role].metrics;
  return (
    <View style={styles.metricGrid}>
      {metrics.map(([label, value, tone]) => (
        <MetricCard key={label} label={label} value={value} tone={tone as Tone} />
      ))}
    </View>
  );
}

function ActionList({ role }: { role: UserRole }) {
  const routes: Record<string, string> = {
    "Submit work": "/student/tasks",
    "Sunday report": "/student/sunday-report",
    "Build portfolio": "/student/portfolio",
    "Redeem coupon": "/student/coupons",
    "Create project": "/developer/projects",
    "Assign task": "/developer/projects",
    "Review submissions": "/developer/review",
    "Mentor report": "/developer/reports",
    "Request project": "/client/projects",
    "View revisions": "/client/projects",
    "Track payment": "/client/projects",
    "Give feedback": "/client/projects",
    "Create offer": "/partner/create-offer",
    "Verify coupon": "/partner/verify-coupon",
    History: "/partner/redemption-history",
    "Business profile": "/partner/business-profile",
    "Approve users": "/admin/users",
    Reports: "/admin/reports",
    Payments: "/admin/payments",
    Coupons: "/admin/coupons"
  };

  return (
    <View style={styles.actions}>
      {dashboardCopy[role].actions.map((action) => (
        <Pressable
          key={action}
          style={styles.actionRow}
          onPress={() => router.push(routes[action] as never)}
        >
          <Text style={styles.actionText}>{action}</Text>
          <Feather name="chevron-right" size={18} color={colors.muted} />
        </Pressable>
      ))}
    </View>
  );
}

function StudentDashboard() {
  const [activeTab, setActiveTab] = useState<(typeof studentTabs)[number]["key"]>("home");

  return (
    <>
      <View style={styles.tabBar}>
        {studentTabs.map((tab) => (
          <Pressable
            key={tab.key}
            style={[styles.tabItem, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Feather
              name={tab.icon as keyof typeof Feather.glyphMap}
              size={18}
              color={activeTab === tab.key ? colors.blue : colors.muted}
            />
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>

      {activeTab === "home" ? (
        <>
          <MetricGrid role={UserRole.STUDENT} />
          <Card>
            <SectionTitle title="Quick tools" />
            <View style={styles.toolGrid}>
              {[
                ["Skills", "/student/skill-selection", "book"],
                ["Roadmap", "/student/roadmap", "map"],
                ["Classes", "/student/night-classes", "moon"],
                ["Wallet", "/student/points-wallet", "credit-card"],
                ["Certificates", "/student/certificates", "award"],
                ["Profile", "/student/profile-settings", "settings"]
              ].map(([label, path, icon]) => (
                <Pressable key={label} style={styles.toolButton} onPress={() => router.push(path as never)}>
                  <Feather name={icon as keyof typeof Feather.glyphMap} size={18} color={colors.blue} />
                  <Text style={styles.toolText}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
          <Card>
            <SectionTitle title="Upcoming night class" action={<Pill label="Tonight" tone="blue" />} />
            <Text style={styles.cardTitle}>Website demo and task correction</Text>
            <Text style={styles.body}>9:00 PM to 10:30 PM with Ravi PixelForge.</Text>
          </Card>
          <ActionList role={UserRole.STUDENT} />
        </>
      ) : null}

      {activeTab === "learn" ? (
        <Card>
          <SectionTitle title="Learning roadmap" />
          {["HTML/CSS basics", "Responsive layout", "Client feedback", "Portfolio writeup"].map((item, index) => (
            <View key={item} style={styles.timelineRow}>
              <View style={[styles.timelineDot, index < 2 && { backgroundColor: colors.green }]} />
              <Text style={styles.body}>{item}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {activeTab === "tasks" ? (
        <>
          {studentTasks.map((task) => (
            <Card key={task.id}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>{task.title}</Text>
                <Pill label={task.status} tone={task.status === "APPROVED" ? "green" : "gold"} />
              </View>
              <Text style={styles.body}>{task.project}</Text>
              <Text style={styles.reward}>{task.reward}</Text>
            </Card>
          ))}
          <PrimaryButton label="Open task workflow" icon="upload" onPress={() => router.push("/student/tasks")} />
        </>
      ) : null}

      {activeTab === "portfolio" ? (
        <Card>
          <SectionTitle title="Portfolio builder" action={<Pill label="68%" tone="gold" />} />
          <Text style={styles.body}>3 verified project badges, 2 certificates, and mentor feedback ready.</Text>
          <PrimaryButton label="Build portfolio" icon="briefcase" onPress={() => router.push("/student/portfolio")} />
        </Card>
      ) : null}

      {activeTab === "coupons" ? (
        <>
          {coupons.map((coupon) => (
            <Card key={coupon.title}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>{coupon.title}</Text>
                <Pill label={`${coupon.points} pts`} tone="green" />
              </View>
              <Text style={styles.body}>{coupon.partner} - {coupon.category}</Text>
            </Card>
          ))}
          <PrimaryButton label="Open coupon wallet" icon="gift" tone="green" onPress={() => router.push("/student/coupons")} />
        </>
      ) : null}
    </>
  );
}

function DeveloperDashboard() {
  return (
    <>
      <MetricGrid role={UserRole.DEVELOPER} />
      <Card>
        <SectionTitle title="Mentor tools" />
        <View style={styles.toolGrid}>
          {[
            ["Brand", "/developer/brand-profile", "star"],
            ["Classes", "/developer/night-classes", "moon"],
            ["Progress", "/developer/student-progress", "trending-up"],
            ["Earnings", "/developer/earnings", "dollar-sign"]
          ].map(([label, path, icon]) => (
            <Pressable key={label} style={styles.toolButton} onPress={() => router.push(path as never)}>
              <Feather name={icon as keyof typeof Feather.glyphMap} size={18} color={colors.purple} />
              <Text style={styles.toolText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>
      <Card>
        <SectionTitle title="Client project pipeline" action={<IconButton icon="plus" onPress={() => router.push("/developer/projects")} />} />
        {projects.map((project) => (
          <View key={project.title} style={styles.compactRow}>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>{project.title}</Text>
              <Text style={styles.body}>{project.service} - {project.budget}</Text>
            </View>
            <Pill label={project.source} tone={project.source === "DEVELOPER_SIDE" ? "purple" : "blue"} />
          </View>
        ))}
      </Card>
      <ActionList role={UserRole.DEVELOPER} />
    </>
  );
}

function ClientDashboard() {
  return (
    <>
      <MetricGrid role={UserRole.CLIENT} />
      <Card>
        <SectionTitle title="Project tracking" />
        {projects.slice(0, 2).map((project) => (
          <View key={project.title} style={styles.compactRow}>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>{project.title}</Text>
              <Text style={styles.body}>{project.status} - {project.budget}</Text>
            </View>
            <Pill label={project.service} tone="blue" />
          </View>
        ))}
      </Card>
      <ActionList role={UserRole.CLIENT} />
    </>
  );
}

function PartnerDashboard() {
  return (
    <>
      <MetricGrid role={UserRole.PARTNER} />
      <Card>
        <SectionTitle title="Coupon verification" action={<Pill label="Live" tone="green" />} />
        <Text style={styles.body}>Verify generated student coupon codes and store redemption history.</Text>
        <PrimaryButton label="Verify coupon" icon="check-circle" tone="green" onPress={() => router.push("/partner/verify-coupon")} />
      </Card>
      <ActionList role={UserRole.PARTNER} />
    </>
  );
}

function AdminDashboard() {
  return (
    <>
      <MetricGrid role={UserRole.ADMIN} />
      <Card>
        <SectionTitle title="Admin views" />
        <View style={styles.toolGrid}>
          {[
            ["Projects", "/admin/projects", "briefcase"],
            ["Reports", "/admin/reports", "file-text"],
            ["Payments", "/admin/payments", "dollar-sign"],
            ["Coupons", "/admin/coupons", "tag"],
            ["Complaints", "/admin/complaints", "alert-circle"],
            ["Analytics", "/admin/analytics", "bar-chart-2"]
          ].map(([label, path, icon]) => (
            <Pressable key={label} style={styles.toolButton} onPress={() => router.push(path as never)}>
              <Feather name={icon as keyof typeof Feather.glyphMap} size={18} color={colors.blue} />
              <Text style={styles.toolText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>
      <Card>
        <SectionTitle title="Operations queue" />
        {["2 partner offers pending", "9 task reviews pending", "20 Sunday reports submitted", "5 payment records tracked"].map((item) => (
          <View key={item} style={styles.compactRow}>
            <Text style={styles.body}>{item}</Text>
            <Feather name="activity" size={17} color={colors.blue} />
          </View>
        ))}
      </Card>
      <ActionList role={UserRole.ADMIN} />
    </>
  );
}

export default function DashboardScreen() {
  const params = useLocalSearchParams();
  const role = useMemo(() => parseRole(params.role), [params.role]);
  const copy = dashboardCopy[role];

  return (
    <Screen>
      <View style={styles.topRow}>
        <Header eyebrow={roleLabels[role]} title={copy.title} subtitle={copy.subtitle} />
        <IconButton icon="log-out" tone="neutral" onPress={() => router.replace("/auth/login")} />
      </View>

      {role === UserRole.STUDENT ? <StudentDashboard /> : null}
      {role === UserRole.DEVELOPER ? <DeveloperDashboard /> : null}
      {role === UserRole.CLIENT ? <ClientDashboard /> : null}
      {role === UserRole.PARTNER ? <PartnerDashboard /> : null}
      {role === UserRole.ADMIN ? <AdminDashboard /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "flex-start",
    justifyContent: "space-between"
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: spacing.sm
  },
  actions: {
    gap: spacing.sm
  },
  actionRow: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  actionText: {
    color: colors.ink,
    fontWeight: "800"
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 6,
    gap: 4
  },
  tabItem: {
    flex: 1,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    gap: 3
  },
  tabActive: {
    backgroundColor: colors.blueSoft
  },
  tabText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "800"
  },
  tabTextActive: {
    color: colors.blue
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    alignItems: "center"
  },
  compactRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.xs
  },
  flex: {
    flex: 1
  },
  cardTitle: {
    color: colors.ink,
    fontWeight: "800",
    fontSize: 15
  },
  body: {
    color: colors.muted,
    lineHeight: 20
  },
  reward: {
    color: colors.green,
    fontWeight: "800"
  },
  timelineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border
  },
  toolGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  toolButton: {
    width: "31%",
    minHeight: 70,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 8
  },
  toolText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center"
  }
});
