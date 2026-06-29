// components/MainHeader.tsx
import { StyleSheet, Text, View } from "react-native";

export default function MainHeader() {
  return (
    <View style={styles.header}>
      {/* Pasek statusu telefonu */}
      <View style={styles.statusBarMock}>
        <Text style={styles.timeText}>14:02</Text>
        <Text style={styles.appName}>VPharma</Text>
        <Text style={styles.batteryText}>... 69%</Text>
      </View>

      {/* Zakładki */}
      <View style={styles.tabContainer}>
        <View style={[styles.tab, styles.activeTab]}>
          <Text style={styles.activeTabText}>🔔 Powiadomienia</Text>
        </View>
        <View style={styles.tab}>
          <Text style={styles.tabText}>📁 Historia</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 10,
    backgroundColor: "#1A1F2C",
  },
  statusBarMock: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  timeText: {
    color: "#FFF",
    fontWeight: "bold",
  },
  appName: {
    color: "#FFF",
    fontWeight: "bold",
  },
  batteryText: {
    color: "#FFF",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#1A1F2C",
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  activeTab: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  tabText: {
    color: "#FFF",
    fontSize: 16,
  },
  activeTabText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "bold",
  },
});
