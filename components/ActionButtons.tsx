// components/ActionButtons.tsx
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { supabase } from "../lib/supabase"; // Importujemy supabase do wylogowania

export default function ActionButtons() {
  // Funkcja obsługująca wylogowanie
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <View style={styles.buttonContainer}>
      {/* Przycisk PRZYJĄŁEM */}
      <TouchableOpacity style={styles.acceptButton} activeOpacity={0.8}>
        <Text style={styles.acceptButtonText}>✔️ PRZYJĄŁEM LEK</Text>
      </TouchableOpacity>

      {/* Przycisk POMIŃ */}
      <TouchableOpacity style={styles.skipButton} activeOpacity={0.8}>
        <Text style={styles.skipButtonText}>POMIŃ TĘ DAWKĘ</Text>
      </TouchableOpacity>

      {/* TYMCZASOWY PRZYCISK WYLOGOWANIA DO TESTÓW */}
      <TouchableOpacity
        style={styles.testLogoutButton}
        activeOpacity={0.8}
        onPress={handleLogout}
      >
        <Text style={styles.testLogoutText}>🚪 WYLOGUJ (PROFIL TESTOWY)</Text>
      </TouchableOpacity>

      {/* Przycisk ZADZWOŃ */}
      <TouchableOpacity style={styles.callButton} activeOpacity={0.8}>
        <Text style={styles.callButtonText}>📞 ZADZWOŃ DO OPIEKUNA</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    backgroundColor: "#F8F9FA",
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  acceptButton: {
    backgroundColor: "#00C897",
    paddingVertical: 18,
    borderRadius: 16,
    marginBottom: 12,
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  acceptButtonText: {
    color: "#FFF",
    fontSize: 20,
    fontWeight: "bold",
  },
  skipButton: {
    backgroundColor: "#FFF",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 12, // Zmniejszony margines, żeby zmieścić przycisk testowy
    borderWidth: 2,
    borderColor: "#E9ECEF",
  },
  skipButtonText: {
    color: "#6C757D",
    fontSize: 18,
    fontWeight: "600",
  },
  testLogoutButton: {
    backgroundColor: "#475569", // Stonowany szary kolor, wyróżniający go od reszty
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 25,
  },
  testLogoutText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "600",
  },
  callButton: {
    backgroundColor: "#D90429",
    paddingVertical: 18,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: -24,
  },
  callButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 1,
  },
});
