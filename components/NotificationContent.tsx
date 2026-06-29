// components/NotificationContent.tsx
import { StyleSheet, Text, View } from "react-native";

export default function NotificationContent() {
  return (
    <View style={styles.content}>
      {/* Kropki paginacji */}
      <View style={styles.pagination}>
        <View style={[styles.pageDot, styles.activeDot]} />
        <View style={styles.pageDot} />
        <View style={styles.pageDot} />
      </View>

      <View style={styles.centerContainer}>
        {/* Nowoczesne kółko z ikoną leku */}
        <View style={styles.pillIconContainer}>
          <Text style={styles.pillPlaceholder}>💊</Text>
        </View>

        {/* Informacje o leku */}
        <Text style={styles.smallTitle}>ANONS MEDYCZNY</Text>
        <Text style={styles.medicationName}>Paracetamol 500mg</Text>
        <Text style={styles.medicationAmount}>(1 szt.)</Text>

        <View style={styles.timeBadge}>
          <Text style={styles.scheduledTime}>Zaplanowano na: 14:00</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    backgroundColor: "#F8F9FA", // Czyste, jasne tło zamiast żółtego
    paddingHorizontal: 24,
    alignItems: "center",
  },
  pagination: {
    flexDirection: "row",
    marginTop: 15,
    marginBottom: 10,
  },
  pageDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#CED4DA",
    marginHorizontal: 6,
  },
  activeDot: {
    backgroundColor: "#1A1F2C",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    paddingBottom: 10,
  },
  pillIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 25,
    // Elegancki cień pod ikoną
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: "#E9ECEF",
  },
  pillPlaceholder: {
    fontSize: 55,
  },
  smallTitle: {
    fontSize: 14,
    color: "#6C757D",
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 10,
  },
  medicationName: {
    fontSize: 32,
    color: "#1A1F2C",
    fontWeight: "bold",
    textAlign: "center",
  },
  medicationAmount: {
    fontSize: 26,
    color: "#495057",
    fontWeight: "600",
    textAlign: "center",
    marginTop: 5,
  },
  timeBadge: {
    backgroundColor: "#E8F0FE",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginTop: 20,
  },
  scheduledTime: {
    fontSize: 16,
    color: "#1A73E8",
    fontWeight: "600",
  },
});
