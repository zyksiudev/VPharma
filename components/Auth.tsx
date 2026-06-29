// components/Auth.tsx
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

type UserRole = "senior" | "opiekun" | "administrator";

export default function Auth() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [role, setRole] = useState<UserRole>("senior");
  const [licenseCode, setLicenseCode] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);

  // LOGOWANIE
  async function signInWithEmail() {
    if (!email || !password)
      return Alert.alert("Błąd", "Wypełnij e-mail i hasło");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) Alert.alert("Błąd logowania", error.message);
    } catch (err: any) {
      Alert.alert("Błąd połączenia", err.message);
    } finally {
      setLoading(false);
    }
  }

  // REJESTRACJA Z PEŁNĄ DIAGNOSTYKĄ BŁĘDÓW (ODWRÓCONA KOLEJNOŚĆ)
  async function signUpWithEmail() {
    if (!email || !password) {
      return Alert.alert("Błąd", "Wypełnij adres e-mail oraz hasło!");
    }
    if (isRegistering && (!firstName || !lastName || !licenseCode)) {
      return Alert.alert(
        "Błąd",
        "Wszystkie pola oraz Klucz Licencyjny są wymagane!",
      );
    }

    setLoading(true);

    try {
      // KROK 1: Rejestracja w module Auth (Nie blokuje sieci, generuje ID użytkownika)
      console.log("Krok 1: Rejestracja użytkownika w Auth...");
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) {
        setLoading(false);
        return Alert.alert("Błąd Auth Supabase", authError.message);
      }

      const user = authData?.user;
      if (!user) {
        setLoading(false);
        return Alert.alert(
          "Błąd systemu",
          "Nie udało się utworzyć obiektu użytkownika.",
        );
      }

      console.log("Użytkownik utworzony w Auth pomyślnie. ID:", user.id);

      // KROK 2: Weryfikacja klucza licencyjnego przy użyciu .maybeSingle() zamiast zawieszającego się .single()
      console.log("Krok 2: Weryfikacja klucza w bazie:", licenseCode.trim());
      const { data: license, error: licenseError } = await supabase
        .from("licenses")
        .select("*")
        .eq("code", licenseCode.trim())
        .eq("is_used", false)
        .maybeSingle();

      if (licenseError || !license) {
        console.log("Błąd bazy kluczy:", licenseError);
        setLoading(false);
        return Alert.alert(
          "Błąd licencji",
          "Podany klucz jest nieprawidłowy lub został już zużyty.",
        );
      }

      if (license.type !== role) {
        setLoading(false);
        return Alert.alert(
          "Niezgodność roli",
          `Ten klucz uprawnia do rejestracji wyłącznie jako: ${license.type.toUpperCase()}.`,
        );
      }

      // KROK 3: Aktualizacja/Wstawienie profilu użytkownika
      console.log("Krok 3: Zapisywanie danych profilu dla ID:", user.id);
      const caregiverId = role === "senior" ? license.created_by : null;

      const { error: profileError } = await supabase.from("profiles").upsert({
        id: user.id,
        first_name: firstName,
        last_name: lastName,
        role: role,
        caregiver_id: caregiverId,
      });

      if (profileError) {
        console.error("Błąd zapisu profilu:", profileError);
        setLoading(false);
        return Alert.alert("Błąd zapisu profilu w DB", profileError.message);
      }

      // KROK 4: Oznaczenie klucza jako zużyty
      console.log("Krok 4: Oznaczanie klucza jako zużyty...");
      await supabase
        .from("licenses")
        .update({ is_used: true })
        .eq("id", license.id);

      Alert.alert(
        "Sukces!",
        `Konto ${role.toUpperCase()} utworzone pomyślnie!`,
      );

      // Automatyczne logowanie po rejestracji, aby od razu przełączyć ekran
      await supabase.auth.signInWithPassword({ email, password });
    } catch (globalError: any) {
      console.error("Błąd krytyczny aplikacji:", globalError);
      Alert.alert(
        "Błąd krytyczny aplikacji",
        globalError.message || "Nieznany błąd sieciowy.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>VPharma</Text>
      <Text style={styles.subtitle}>
        {isRegistering
          ? "Rejestracja z kluczem licencji"
          : "Logowanie do systemu"}
      </Text>

      {isRegistering && (
        <View style={styles.roleSelectorContainer}>
          <Text style={styles.label}>Wybierz typ konta do aktywacji:</Text>
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tabButton,
                role === "senior" && styles.tabActiveSenior,
              ]}
              onPress={() => setRole("senior")}
            >
              <Text
                style={[
                  styles.tabText,
                  role === "senior" && styles.tabTextActive,
                ]}
              >
                Senior
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tabButton,
                role === "opiekun" && styles.tabActiveOpiekun,
              ]}
              onPress={() => setRole("opiekun")}
            >
              <Text
                style={[
                  styles.tabText,
                  role === "opiekun" && styles.tabTextActive,
                ]}
              >
                Opiekun
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tabButton,
                role === "administrator" && styles.tabActiveAdmin,
              ]}
              onPress={() => setRole("administrator")}
            >
              <Text
                style={[
                  styles.tabText,
                  role === "administrator" && styles.tabTextActive,
                ]}
              >
                Admin
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {isRegistering && (
        <>
          <View style={styles.verticallySpaced}>
            <TextInput
              style={[styles.input, styles.inputLicense]}
              onChangeText={setLicenseCode}
              value={licenseCode}
              placeholder="Klucz licencji (np. CARE-TEST-2026)"
              placeholderTextColor="#A0AEC0"
              autoCapitalize="characters"
            />
          </View>
          <View style={styles.verticallySpaced}>
            <TextInput
              style={styles.input}
              onChangeText={setFirstName}
              value={firstName}
              placeholder="Imię"
              placeholderTextColor="#999"
            />
          </View>
          <View style={styles.verticallySpaced}>
            <TextInput
              style={styles.input}
              onChangeText={setLastName}
              value={lastName}
              placeholder="Nazwisko"
              placeholderTextColor="#999"
            />
          </View>
        </>
      )}

      <View style={styles.verticallySpaced}>
        <TextInput
          style={styles.input}
          onChangeText={setEmail}
          value={email}
          placeholder="email@adres.pl"
          placeholderTextColor="#999"
          autoCapitalize="none"
          keyboardType="email-address"
        />
      </View>
      <View style={styles.verticallySpaced}>
        <TextInput
          style={styles.input}
          secureTextEntry={true}
          onChangeText={setPassword}
          value={password}
          placeholder="Hasło (min. 6 znaków)"
          placeholderTextColor="#999"
          autoCapitalize="none"
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#38BDF8" style={styles.mt20} />
      ) : !isRegistering ? (
        <>
          <TouchableOpacity
            style={[styles.buttonLogin, styles.mt20]}
            onPress={signInWithEmail}
          >
            <Text style={styles.buttonText}>ZALOGUJ SIĘ</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.toggleMode}
            onPress={() => setIsRegistering(true)}
          >
            <Text style={styles.toggleText}>
              Nie masz konta? Zarejestruj się z licencją
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <TouchableOpacity
            style={[styles.buttonRegister, styles.mt20]}
            onPress={signUpWithEmail}
          >
            <Text style={styles.buttonText}>AKTYWUJ KONTO I PROFIL</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.toggleMode}
            onPress={() => setIsRegistering(false)}
          >
            <Text style={styles.toggleText}>Masz już konto? Zaloguj się</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: "#1A1F2C",
    justifyContent: "center",
  },
  title: {
    fontSize: 44,
    fontWeight: "bold",
    color: "#FFF",
    textAlign: "center",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: "#94A3B8",
    textAlign: "center",
    marginBottom: 25,
    fontWeight: "500",
  },
  roleSelectorContainer: { marginBottom: 15 },
  label: { color: "#94A3B8", fontSize: 15, marginBottom: 8, fontWeight: "600" },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#11141D",
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: "#334155",
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
  },
  tabText: { color: "#94A3B8", fontSize: 15, fontWeight: "600" },
  tabTextActive: { color: "#000" },
  tabActiveSenior: { backgroundColor: "#FFCC00" },
  tabActiveOpiekun: { backgroundColor: "#00C897" },
  tabActiveAdmin: { backgroundColor: "#38BDF8" },
  verticallySpaced: { paddingVertical: 6, alignSelf: "stretch" },
  input: {
    backgroundColor: "#FFF",
    padding: 16,
    borderRadius: 12,
    fontSize: 17,
    color: "#000",
  },
  inputLicense: {
    borderColor: "#38BDF8",
    borderWidth: 2,
    backgroundColor: "#1E293B",
    color: "#FFF",
    fontWeight: "bold",
  },
  buttonLogin: {
    backgroundColor: "#00C897",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonRegister: {
    backgroundColor: "#38BDF8",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: { color: "#000", fontSize: 18, fontWeight: "bold" },
  toggleMode: { marginTop: 20, alignItems: "center" },
  toggleText: {
    color: "#94A3B8",
    fontSize: 15,
    textDecorationLine: "underline",
  },
  mt20: { marginTop: 20 },
});
