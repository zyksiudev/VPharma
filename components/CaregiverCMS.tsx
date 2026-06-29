// components/CaregiverCMS.tsx
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { supabase } from "../lib/supabase";
import { getDetailedMedicine } from "../src/api/nfzApi";
import CaregiverScheduler from "./CaregiverScheduler";

const { width } = Dimensions.get("window");
const isTablet = width > 768;

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  address?: string;
  multiple_seniors_at_address?: boolean;
  notes?: string;
  shopping_list?: string;
  medications?: string;
  birth_date?: string;
  chronic_diseases?: string;
  allergies?: string;
  health_status?: "Stabilny" | "Uwaga" | "Krytyczny";
  last_vital_signs?: string;
  recommendations?: string;
}

export default function CaregiverCMS() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [caregiverName, setCaregiverName] = useState<string>("Ładowanie...");
  const [caregiverId, setCaregiverId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [nfzMedicines, setNfzMedicines] = useState<any[]>([]); // Pełna lista z API
  const [filteredMedicines, setFilteredMedicines] = useState<any[]>([]); // Podpowiedzi
  useEffect(() => {
    async function loadNfzData() {
      // Pobieramy większą paczkę leków (np. 100 sztuk), żeby mieć z czego podpowiadać
      const data = await getDetailedMedicine(1, 100);
      setNfzMedicines(data);
    }
    loadNfzData();
  }, []);

  // Nawigacja i Tryby panelu szczegółów
  const [activeTab, setActiveTab] = useState<"preview" | "edit">("preview");
  const [showFeedbackModal, setShowFeedbackModal] = useState<boolean>(false);
  const [showAddressLinker, setShowAddressLinker] = useState<boolean>(false);

  // Formularz zgłaszania błędów / propozycji
  const [feedbackType, setFeedbackType] = useState<"Błąd" | "Propozycja">(
    "Błąd",
  );
  const [feedbackContent, setFeedbackContent] = useState("");

  // Stany formularza edycji danych seniora
  const [address, setAddress] = useState("");
  const [multipleSeniors, setMultipleSeniors] = useState(false);
  const [notes, setNotes] = useState("");
  const [shoppingList, setShoppingList] = useState("");
  const [medications, setMedications] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [chronicDiseases, setChronicDiseases] = useState("");
  const [allergies, setAllergies] = useState("");
  const [healthStatus, setHealthStatus] = useState<
    "Stabilny" | "Uwaga" | "Krytyczny"
  >("Stabilny");
  const [lastVitalSigns, setLastVitalSigns] = useState("");
  const [recommendations, setRecommendations] = useState("");

  useEffect(() => {
    // AUTOMATYCZNE LOGOWANIE (Sprawdzanie i nasłuchiwanie aktywnej sesji Supabase)
    const checkExistingSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        fetchCaregiverDataAndPatients();
      } else {
        setLoading(false);
      }
    };

    checkExistingSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchCaregiverDataAndPatients();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchCaregiverDataAndPatients() {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      setCaregiverId(user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", user.id)
        .single();

      if (profile) {
        setCaregiverName(`${profile.first_name} ${profile.last_name}`);
      }

      const { data: myPatients, error } = await supabase
        .from("profiles")
        .select(
          `
          id, first_name, last_name, role, address, multiple_seniors_at_address, 
          notes, shopping_list, medications, birth_date, chronic_diseases, 
          allergies, health_status, last_vital_signs, recommendations
        `,
        )
        .eq("caregiver_id", user.id)
        .eq("role", "senior");

      if (!error && myPatients) {
        setPatients(myPatients);
        if (selectedPatient) {
          const updated = myPatients.find((p) => p.id === selectedPatient.id);
          if (updated) setSelectedPatient(updated || null);
        }
      }
    } catch (err) {
      console.error("Błąd ładowania danych CMS:", err);
    } finally {
      setLoading(false);
    }
  }
  function handleSearchMedicine(text: string) {
    setMedications(text); // Aktualizujemy to, co widać w polu tekstowym

    if (text.trim() === "") {
      setFilteredMedicines([]); // Jeśli pole jest puste, czyścimy podpowiedzi
      return;
    }

    // Filtrujemy leki z NFZ po nazwie lub substancji czynnej
    const filtered = nfzMedicines.filter(
      (med) =>
        med.name.toLowerCase().includes(text.toLowerCase()) ||
        med.substance.toLowerCase().includes(text.toLowerCase()),
    );

    setFilteredMedicines(filtered);
  }

  function handleSelectPatient(patient: Patient) {
    setSelectedPatient(patient);
    setAddress(patient.address || "");
    setMultipleSeniors(patient.multiple_seniors_at_address || false);
    setNotes(patient.notes || "");
    setShoppingList(patient.shopping_list || "");
    setMedications(patient.medications || "");
    setBirthDate(patient.birth_date || "");
    setChronicDiseases(patient.chronic_diseases || "");
    setAllergies(patient.allergies || "");
    setHealthStatus(patient.health_status || "Stabilny");
    setLastVitalSigns(patient.last_vital_signs || "");
    setRecommendations(patient.recommendations || "");
    setActiveTab("preview");
    setShowAddressLinker(false);
  }

  async function handleSaveChanges() {
    if (!selectedPatient) return;
    try {
      setSaving(true);
      const { error } = await supabase
        .from("profiles")
        .update({
          address,
          multiple_seniors_at_address: multipleSeniors,
          notes,
          shopping_list: shoppingList,
          medications,
          birth_date: birthDate || null,
          chronic_diseases: chronicDiseases,
          allergies,
          health_status: healthStatus,
          last_vital_signs: lastVitalSigns,
          recommendations,
        })
        .eq("id", selectedPatient.id);

      if (error) throw error;
      Alert.alert(
        "Zapisano",
        "Karta medyczna pacjenta została zaktualizowana.",
      );
      await fetchCaregiverDataAndPatients();
      setActiveTab("preview");
    } catch (err: any) {
      Alert.alert("Błąd zapisu", err.message);
    } finally {
      setSaving(false);
    }
  }

  async function linkAnotherSeniorToAddress(targetSeniorId: string) {
    if (!address) {
      return Alert.alert(
        "Błąd",
        "Najpierw uzupełnij i zapisz adres tego seniora!",
      );
    }
    try {
      setSaving(true);

      // Aktualizacja pierwszego konta
      await supabase
        .from("profiles")
        .update({ multiple_seniors_at_address: true, address: address })
        .eq("id", selectedPatient?.id);

      // Przypisanie tego samego adresu do drugiego konta
      const { error } = await supabase
        .from("profiles")
        .update({
          address: address,
          multiple_seniors_at_address: true,
        })
        .eq("id", targetSeniorId);

      if (error) throw error;

      Alert.alert(
        "Powiązano adres!",
        "Drugie konto zostało pomyślnie przypisane do tego samego adresu.",
      );
      setShowAddressLinker(false);
      setMultipleSeniors(true);
      await fetchCaregiverDataAndPatients();
    } catch (err: any) {
      Alert.alert("Błąd powiązywania", err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSendFeedback() {
    if (!feedbackContent.trim()) {
      return Alert.alert("Błąd", "Wpisz treść zgłoszenia.");
    }

    const DISCORD_WEBHOOK_URL =
      "https://discord.com/api/webhooks/1521264528569139311/lfscqLZ4PN0VurMqqWb9p6lfU13OLRl2Mo5yycagvIQLESa45Fz4SCaqvCrO3wJ5eCw4";

    // Bezpieczny warunek sprawdzający – nie zablokuje Twojego właściwego linku
    if (!DISCORD_WEBHOOK_URL || DISCORD_WEBHOOK_URL.includes("TWÓJ_DISCORD")) {
      return Alert.alert(
        "Błąd konfiguracji",
        "Nie ustawiono prawidłowego adresu URL dla Webhooka Discord w kodzie.",
      );
    }

    try {
      const discordPayload = {
        embeds: [
          {
            title:
              feedbackType === "Błąd"
                ? "🪲 Nowe zgłoszenie błędu"
                : "💡 Nowa propozycja zmian",
            color: feedbackType === "Błąd" ? 15548997 : 3447003,
            timestamp: new Date().toISOString(),
            fields: [
              {
                name: "👤 Wysłane przez:",
                value: `**Użytkownik:** ${caregiverName}\n**UUID:** \`${caregiverId}\``,
                inline: false,
              },
              {
                name: "📝 Treść zgłoszenia:",
                value: feedbackContent,
                inline: false,
              },
              {
                name: "📱 System operacyjny / Środowisko:",
                value: isTablet
                  ? "Tablet / Panel Desktopowy"
                  : "Telefon Komórkowy",
                inline: true,
              },
            ],
            footer: {
              text: "VPharma CMS Support System • v2.9.5",
            },
          },
        ],
      };

      const response = await fetch(DISCORD_WEBHOOK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(discordPayload),
      });

      if (!response.ok) {
        throw new Error(`Serwer Discord zwrócił status: ${response.status}`);
      }

      Alert.alert(
        "Dziękujemy!",
        "Twoje zgłoszenie zostało pomyślnie dostarczone na kanał administracyjny Discord.",
      );

      // Czyszczenie i zamknięcie modala po sukcesie
      setFeedbackContent("");
      setShowFeedbackModal(false);
    } catch (err: any) {
      console.error("Błąd wysyłania na webhook:", err);
      Alert.alert(
        "Błąd wysyłki",
        `Nie udało się przesłać danych na Discord: ${err.message}`,
      );
    }
  }

  function calculateAge(dateString?: string) {
    if (!dateString) return "Brak danych";
    const today = new Date();
    const birthDate = new Date(dateString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return `${age} lat`;
  }

  function getStatusStyle(status?: string) {
    if (status === "Krytyczny")
      return { box: styles.badgeUrgent, text: styles.txtUrgent };
    if (status === "Uwaga")
      return { box: styles.badgeWarning, text: styles.txtWarning };
    return { box: styles.badgeStable, text: styles.txtStable };
  }

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#00C897" />
        <Text style={styles.loaderText}>
          Automatyczne logowanie i synchronizacja sesji...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 1. TOP NAV BAR */}
      <View style={styles.topNav}>
        <View style={styles.logoRow}>
          <View style={styles.logoBox}>
            <Text style={styles.logoEmoji}>🔗</Text>
          </View>
          <Text style={styles.logoText}>
            VPharma <Text style={styles.ver}>v2.9.5</Text>
          </Text>
        </View>
      </View>

      <View style={styles.mainLayout}>
        {/* 2. SIDEBAR OPIEKUNA Z PANELAMI AKCJI W DOLNYM ROGU */}
        <View style={styles.sidebar}>
          <View style={styles.sidebarTopContent}>
            <View style={styles.caregiverInfo}>
              <Text style={styles.label}>OPIEKUN MEDYCZNY</Text>
              <Text style={styles.caregiverName}>{caregiverName}</Text>
              <Text style={styles.caregiverUuid}>UUID: {caregiverId}</Text>
            </View>
          </View>

          {/* DOLNY RÓG SIDEBARU - FORMULARZ I WYLOGOWANIE */}
          <View style={styles.sidebarFooter}>
            <TouchableOpacity
              style={styles.feedbackBtn}
              onPress={() => setShowFeedbackModal(true)}
            >
              <Text style={styles.feedbackBtnText}>
                🛡️ Zgłoś błąd / propozycję
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={() => supabase.auth.signOut()}
            >
              <Text style={styles.logoutText}>🚪 Wyloguj z systemu</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. ŚRODKOWA LISTA PACJENTÓW */}
        <View style={styles.content}>
          <Text style={styles.headerTitle}>Twoi Pacjenci</Text>
          <ScrollView contentContainerStyle={styles.patientList}>
            {patients.map((p) => {
              const statusColors = getStatusStyle(p.health_status);
              return (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.pCard,
                    selectedPatient?.id === p.id && styles.pCardSelected,
                  ]}
                  onPress={() => handleSelectPatient(p)}
                >
                  <View style={styles.pAvatar}>
                    <Text style={styles.pAvatarText}>
                      {p.first_name?.[0]}
                      {p.last_name?.[0]}
                    </Text>
                  </View>
                  <View style={styles.pInfo}>
                    <View style={styles.pTopRow}>
                      <Text style={styles.pName}>
                        {p.first_name} {p.last_name}{" "}
                        <Text style={styles.pAgeMini}>
                          {calculateAge(p.birth_date)}
                        </Text>
                      </Text>
                      <View style={[styles.statusBadgeBase, statusColors.box]}>
                        <Text style={statusColors.text}>
                          {p.health_status || "Stabilny"}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.pChronicMini} numberOfLines={1}>
                      Anamneza:{" "}
                      {p.chronic_diseases || "Brak chorób przewlekłych"}
                    </Text>
                    {p.multiple_seniors_at_address && (
                      <Text style={styles.sharedAddressBadge}>
                        👥 Wspólny lokator
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 4. PRAWY PANEL SZCZEGÓŁÓW (WIDOK / EDYCJA) */}
        {selectedPatient ? (
          <View style={styles.detailsPanel}>
            <Text style={styles.detailsTitle}>
              {selectedPatient.first_name} {selectedPatient.last_name}
            </Text>

            <View style={styles.tabBar}>
              <TouchableOpacity
                style={[
                  styles.tabItem,
                  activeTab === "preview" && styles.tabItemActive,
                ]}
                onPress={() => setActiveTab("preview")}
              >
                <Text
                  style={[
                    styles.tabItemText,
                    activeTab === "preview" && styles.tabItemTextActive,
                  ]}
                >
                  📋 Zobacz Kartę Medyczną
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tabItem,
                  activeTab === "edit" && styles.tabItemActive,
                ]}
                onPress={() => setActiveTab("edit")}
              >
                <Text
                  style={[
                    styles.tabItemText,
                    activeTab === "edit" && styles.tabItemTextActive,
                  ]}
                >
                  ⚙️ Edytuj Profil & Status
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.detailsScroll}>
              {activeTab === "preview" ? (
                <View>
                  <View style={styles.previewCard}>
                    <Text style={styles.previewHeader}>
                      ℹ️ METRYKA PACJENTA:
                    </Text>
                    <Text style={styles.previewText}>
                      Wiek: {calculateAge(selectedPatient.birth_date)} (Data ur.{" "}
                      {selectedPatient.birth_date || "Nie podano"})
                    </Text>
                    <Text style={styles.previewText}>
                      Adres:{" "}
                      {selectedPatient.address || "Brak wprowadzonego adresu"}
                    </Text>
                  </View>

                  <View style={styles.previewCard}>
                    <Text style={styles.previewHeader}>
                      🩺 CHOROBY PRZEWLEKŁE:
                    </Text>
                    <Text style={styles.previewText}>
                      {selectedPatient.chronic_diseases ||
                        "Brak zarejestrowanych chorób."}
                    </Text>
                  </View>

                  <View style={styles.previewCard}>
                    <Text style={styles.previewHeader}>
                      ⚠️ ALERGIE I UCZULENIA:
                    </Text>
                    <Text style={styles.previewText_Alert}>
                      {selectedPatient.allergies || "Brak znanych alergii."}
                    </Text>
                  </View>

                  <View style={styles.previewCard}>
                    <Text style={styles.previewHeader}>
                      📊 OSTATNIE POMIARY ŻYCIOWE:
                    </Text>
                    <Text style={styles.previewText_Vitals}>
                      {selectedPatient.last_vital_signs ||
                        "Brak wykonanych pomiarów."}
                    </Text>
                  </View>

                  <View style={styles.previewCard}>
                    <Text style={styles.previewHeader}>
                      💊 ZALECENIA I ROZPISKA LEKÓW:
                    </Text>
                    <Text style={styles.previewText}>
                      {selectedPatient.medications ||
                        "Brak wprowadzonej rozpiski."}
                    </Text>
                  </View>

                  <View style={styles.previewCard}>
                    <Text style={styles.previewHeader}>
                      📝 UWAGI / NOTATKI OPIEKI:
                    </Text>
                    <Text style={styles.previewText}>
                      {selectedPatient.notes || "Brak dodatkowych notatek."}
                    </Text>
                  </View>
                </View>
              ) : (
                <View>
                  {/* SEKCJA ZMIANY STATUSU */}
                  <Text style={styles.inputLabel}>
                    Status zdrowotny pacjenta
                  </Text>
                  <View style={styles.statusPickerRow}>
                    {(["Stabilny", "Uwaga", "Krytyczny"] as const).map(
                      (status) => (
                        <TouchableOpacity
                          key={status}
                          style={[
                            styles.statusOption,
                            healthStatus === status &&
                              styles.statusOptionSelected,
                          ]}
                          onPress={() => setHealthStatus(status)}
                        >
                          <Text
                            style={{
                              color:
                                healthStatus === status ? "#FFF" : "#94A3B8",
                              fontWeight: "bold",
                            }}
                          >
                            {status}
                          </Text>
                        </TouchableOpacity>
                      ),
                    )}
                  </View>

                  {/* FORMULARZ TEKSTOWY */}
                  <Text style={styles.inputLabel}>
                    Data urodzenia (RRRR-MM-DD)
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={birthDate}
                    onChangeText={setBirthDate}
                    placeholder="np. 1942-04-12"
                    placeholderTextColor="#64748B"
                  />

                  <Text style={styles.inputLabel}>Adres zamieszkania</Text>
                  <TextInput
                    style={styles.input}
                    value={address}
                    onChangeText={setAddress}
                    placeholder="Wpisz adres..."
                    placeholderTextColor="#64748B"
                  />

                  <View style={styles.switchRow}>
                    <Text style={styles.switchLabel}>
                      Wspólne mieszkanie (Wielu seniorów pod tym adresem)
                    </Text>
                    <Switch
                      value={multipleSeniors}
                      onValueChange={setMultipleSeniors}
                      trackColor={{ false: "#334155", true: "#00C897" }}
                    />
                  </View>

                  {/* POWIĄZYWANIE DRUGIEGO KONTA DO ADRESU */}
                  <TouchableOpacity
                    style={styles.linkAddressBtn}
                    onPress={() => setShowAddressLinker(!showAddressLinker)}
                  >
                    <Text style={styles.linkAddressBtnText}>
                      👥 Dodaj drugie konto do tego adresu
                    </Text>
                  </TouchableOpacity>

                  {showAddressLinker && (
                    <View style={styles.linkerBox}>
                      <Text style={styles.linkerTitle}>
                        Wybierz profil, który dzieli mieszkanie z tym pacjentem:
                      </Text>
                      {patients.filter((p) => p.id !== selectedPatient.id)
                        .length === 0 ? (
                        <Text style={styles.linkerEmptyText}>
                          Brak innych seniorów w systemie.
                        </Text>
                      ) : (
                        patients
                          .filter((p) => p.id !== selectedPatient.id)
                          .map((p) => (
                            <TouchableOpacity
                              key={p.id}
                              style={styles.linkerItem}
                              onPress={() => linkAnotherSeniorToAddress(p.id)}
                            >
                              <Text style={styles.linkerItemText}>
                                🔗 Przypisz adres do: {p.first_name}{" "}
                                {p.last_name}
                              </Text>
                            </TouchableOpacity>
                          ))
                      )}
                    </View>
                  )}

                  <Text style={styles.inputLabel}>Choroby przewlekłe</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={chronicDiseases}
                    onChangeText={setChronicDiseases}
                    multiline
                    placeholder="Wpisz schorzenia..."
                    placeholderTextColor="#64748B"
                  />

                  <Text style={styles.inputLabel}>Alergie</Text>
                  <TextInput
                    style={styles.input}
                    value={allergies}
                    onChangeText={setAllergies}
                    placeholder="np. Penicylina"
                    placeholderTextColor="#64748B"
                  />

                  <Text style={styles.inputLabel}>
                    Ostatnie pomiary życiowe
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={lastVitalSigns}
                    onChangeText={setLastVitalSigns}
                    placeholder="np. Puls: 85, Temp: 36.8"
                    placeholderTextColor="#64748B"
                  />

                  <Text style={styles.inputLabel}>Rozpiska leków</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={medications}
                    onChangeText={handleSearchMedicine} // <--- Zmiana funkcji na naszą wyszukiwarkę
                    multiline
                    placeholder="Zacznij pisać nazwę leku z bazy NFZ..."
                    placeholderTextColor="#64748B"
                  />

                  {/* SEKCJA AUTOMATYCZNYCH PODPOWIEDZI Z API NFZ */}
                  {filteredMedicines.length > 0 && (
                    <View
                      style={{
                        marginTop: 5,
                        backgroundColor: "#1E293B",
                        borderRadius: 8,
                        padding: 5,
                      }}
                    >
                      {filteredMedicines.slice(0, 5).map(
                        (
                          med, // Pokazujemy max 5 najlepszych podpowiedzi
                        ) => (
                          <TouchableOpacity
                            key={med.id}
                            style={{
                              padding: 10,
                              borderBottomWidth: 1,
                              borderBottomColor: "#334155",
                            }}
                            onPress={() => {
                              // Po kliknięciu w podpowiedź, wpisujemy oficjalną substancję/nazwę do pola
                              setMedications(`${med.substance} (${med.name})`);
                              setFilteredMedicines([]); // Ukrywamy podpowiedzi po wyborze
                            }}
                          >
                            <Text
                              style={{
                                color: "#FFF",
                                fontSize: 13,
                                fontWeight: "600",
                              }}
                            >
                              {med.name}
                            </Text>
                            <Text
                              style={{
                                color: "#00C897",
                                fontSize: 11,
                                marginTop: 2,
                              }}
                            >
                              Substancja: {med.substance}
                            </Text>
                          </TouchableOpacity>
                        ),
                      )}
                    </View>
                  )}

                  <Text style={styles.inputLabel}>Notatki i uwagi</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                  />

                  <TouchableOpacity
                    style={styles.saveBtn}
                    onPress={handleSaveChanges}
                  >
                    <Text style={styles.saveBtnText}>
                      💾 Zapisz pełną kartę pacjenta
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        ) : (
          <View style={[styles.detailsPanel, styles.detailsEmpty]}>
            <Text style={styles.emptyText}>
              Wybierz podopiecznego, aby zarządzać jego kartą medyczną.
            </Text>
          </View>
        )}
      </View>

      {/* MODAL FORMULARZA ZGŁASZANIA BŁĘDÓW / PROPOZYCJI */}
      <Modal visible={showFeedbackModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Formularz wsparcia VPharma</Text>

            <View style={styles.modalTabs}>
              <TouchableOpacity
                style={[
                  styles.modalTab,
                  feedbackType === "Błąd" && styles.modalTabActive,
                ]}
                onPress={() => setFeedbackType("Błąd")}
              >
                <Text style={styles.modalTabTxt}>🪲 Zgłoś błąd</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalTab,
                  feedbackType === "Propozycja" && styles.modalTabActive,
                ]}
                onPress={() => setFeedbackType("Propozycja")}
              >
                <Text style={styles.modalTabTxt}>💡 Propozycja zmian</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.schedulerContainer}>
              <CaregiverScheduler caregiverId={caregiverId} />
            </View>
            <TextInput
              style={styles.modalInput}
              value={feedbackContent}
              onChangeText={setFeedbackContent}
              multiline
              placeholder="Opisz szczegółowo problem..."
              placeholderTextColor="#64748B"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowFeedbackModal(false)}
              >
                <Text style={styles.cancelBtnTxt}>Anuluj</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sendFeedbackBtn}
                onPress={handleSendFeedback}
              >
                <Text style={styles.sendFeedbackBtnTxt}>Wyślij zgłoszenie</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  loaderContainer: {
    flex: 1,
    backgroundColor: "#0F172A",
    justifyContent: "center",
    alignItems: "center",
  },
  loaderText: { color: "#94A3B8", marginTop: 15, fontSize: 14 },
  topNav: {
    height: 60,
    backgroundColor: "#1E293B",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderColor: "#334155",
  },
  logoRow: { flexDirection: "row", alignItems: "center" },
  logoBox: {
    backgroundColor: "#00C897",
    padding: 6,
    borderRadius: 8,
    marginRight: 10,
  },
  logoEmoji: { color: "#FFF", fontSize: 14 },
  logoText: { color: "#FFF", fontSize: 16, fontWeight: "bold" },
  ver: { fontSize: 11, color: "#64748B" },
  mainLayout: { flex: 1, flexDirection: isTablet ? "row" : "column" },

  sidebar: {
    width: isTablet ? 250 : "100%",
    backgroundColor: "#1E293B",
    borderRightWidth: 1,
    borderColor: "#334155",
    justifyContent: "space-between",
  },
  sidebarTopContent: { flex: 1 },
  caregiverInfo: {
    padding: 15,
    backgroundColor: "#0F172A",
    margin: 10,
    borderRadius: 8,
  },
  label: { color: "#64748B", fontSize: 10, fontWeight: "bold" },
  caregiverName: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "bold",
    marginTop: 2,
  },
  caregiverUuid: {
    color: "#38BDF8",
    fontSize: 11,
    fontFamily: "monospace",
    marginTop: 4,
  },

  sidebarFooter: {
    padding: 10,
    borderTopWidth: 1,
    borderColor: "#334155",
    backgroundColor: "#111827",
  },
  feedbackBtn: {
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#38BDF8",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
    marginBottom: 8,
  },
  feedbackBtnText: { color: "#38BDF8", fontSize: 12, fontWeight: "600" },
  logoutBtn: {
    backgroundColor: "#EF4444",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
  },
  logoutText: { color: "#FFF", fontSize: 12, fontWeight: "bold" },

  content: {
    width: isTablet ? 360 : "100%",
    backgroundColor: "#F8FAFC",
    padding: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 15,
  },
  patientList: { paddingBottom: 20 },
  pCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  pCardSelected: {
    borderColor: "#00C897",
    backgroundColor: "#F0FDF4",
    borderWidth: 1.5,
  },
  pAvatar: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  pAvatarText: { fontWeight: "bold", color: "#475569" },
  pInfo: { flex: 1 },
  pTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pName: { fontSize: 15, fontWeight: "bold", color: "#0F172A" },
  pAgeMini: { fontWeight: "normal", color: "#64748B", fontSize: 13 },
  pChronicMini: { fontSize: 12, color: "#475569", marginTop: 4 },
  sharedAddressBadge: {
    fontSize: 11,
    color: "#0284C7",
    fontWeight: "bold",
    marginTop: 4,
  },

  statusBadgeBase: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
  },
  badgeStable: { backgroundColor: "#DCFCE7" },
  txtStable: { color: "#166534", fontSize: 11, fontWeight: "bold" },
  badgeWarning: { backgroundColor: "#FEF3C7" },
  txtWarning: { color: "#92400E", fontSize: 11, fontWeight: "bold" },
  badgeUrgent: { backgroundColor: "#FEE2E2" },
  txtUrgent: { color: "#991B1B", fontSize: 11, fontWeight: "bold" },

  detailsPanel: { flex: 1, backgroundColor: "#1E293B", padding: 20 },
  detailsEmpty: { justifyContent: "center", alignItems: "center" },
  detailsTitle: {
    color: "#FFF",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#0F172A",
    borderRadius: 8,
    padding: 4,
    marginBottom: 15,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 6,
  },
  tabItemActive: { backgroundColor: "#1E293B" },
  tabItemText: { color: "#94A3B8", fontWeight: "600", fontSize: 13 },
  tabItemTextActive: { color: "#00C897" },
  detailsScroll: { paddingBottom: 40 },

  previewCard: {
    backgroundColor: "#0F172A",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  previewHeader: {
    color: "#38BDF8",
    fontWeight: "bold",
    fontSize: 11,
    marginBottom: 4,
  },
  previewText: { color: "#FFF", fontSize: 14, lineHeight: 20 },
  previewText_Alert: { color: "#FCA5A5", fontSize: 14, fontWeight: "500" },
  previewText_Vitals: {
    color: "#FCD34D",
    fontSize: 14,
    fontFamily: "monospace",
  },

  inputLabel: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#0F172A",
    color: "#FFF",
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  textArea: { height: 60, textAlignVertical: "top" },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  switchLabel: { color: "#FFF", fontSize: 13 },
  linkAddressBtn: {
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#38BDF8",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },
  linkAddressBtnText: { color: "#38BDF8", fontWeight: "bold", fontSize: 13 },
  linkerBox: {
    marginTop: 10,
    backgroundColor: "#11141D",
    padding: 10,
    borderRadius: 8,
  },
  linkerTitle: { color: "#94A3B8", fontSize: 12, marginBottom: 8 },
  linkerEmptyText: { color: "#64748B", fontSize: 12 },
  linkerItem: {
    backgroundColor: "#1E293B",
    padding: 10,
    borderRadius: 6,
    marginBottom: 6,
  },
  linkerItemText: { color: "#FFF", fontSize: 13 },

  statusPickerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 5,
  },
  statusOption: {
    flex: 1,
    backgroundColor: "#0F172A",
    padding: 10,
    alignItems: "center",
    borderRadius: 6,
    marginRight: 5,
    borderWidth: 1,
    borderColor: "#334155",
  },
  statusOptionSelected: { backgroundColor: "#00C897", borderColor: "#00C897" },
  saveBtn: {
    backgroundColor: "#00C897",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  saveBtnText: { color: "#FFF", fontWeight: "bold" },
  emptyText: { color: "#94A3B8" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "90%",
    maxWidth: 500,
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#334155",
  },
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  modalTabs: {
    flexDirection: "row",
    backgroundColor: "#0F172A",
    borderRadius: 8,
    padding: 4,
    marginBottom: 15,
  },
  schedulerContainer: {
    marginBottom: 12,
  },
  modalTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 6,
  },
  modalTabActive: { backgroundColor: "#334155" },
  modalTabTxt: { color: "#FFF", fontSize: 13, fontWeight: "600" },
  modalInput: {
    backgroundColor: "#0F172A",
    color: "#FFF",
    borderRadius: 8,
    padding: 12,
    height: 120,
    textAlignVertical: "top",
    borderWidth: 1,
    borderColor: "#334155",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 15,
  },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 10, marginRight: 10 },
  cancelBtnTxt: { color: "#94A3B8" },
  sendFeedbackBtn: {
    backgroundColor: "#00C897",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
  },
  sendFeedbackBtnTxt: { color: "#FFF", fontWeight: "bold" },
});
// Exportujemy komponent, aby można go było używać w innych częściach aplikacji
