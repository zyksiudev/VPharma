import { Ionicons } from "@expo/vector-icons";
import * as Calendar from "expo-calendar";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { supabase } from "../lib/supabase";

interface Task {
  id: string;
  title: string;
  description: string;
  due_time: string;
  is_completed: boolean;
  patient_id: string;
  system_calendar_event_id: string | null;
  profiles: { first_name: string; last_name: string } | null;
}

interface CaregiverSchedulerProps {
  caregiverId: string;
}

export default function CaregiverScheduler({
  caregiverId,
}: CaregiverSchedulerProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (caregiverId) {
      fetchTasks();
    }
  }, [caregiverId]);

  // Pobieranie harmonogramu z Supabase z uwzględnieniem relacji do profiles
  const fetchTasks = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("tasks")
        .select(
          `
          id, title, description, due_time, is_completed, patient_id, system_calendar_event_id,
          profiles ( first_name, last_name )
        `,
        )
        .eq("caregiver_id", caregiverId)
        .order("due_time", { ascending: true });

      if (error) throw error;
      setTasks(data as unknown as Task[]);
    } catch (error: any) {
      Alert.alert("Błąd pobierania harmonogramu", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Obsługa checklisty (Zmień status wykonania zadania)
  const toggleTaskCompletion = async (
    taskId: string,
    currentStatus: boolean,
  ) => {
    try {
      const { error } = await supabase
        .from("tasks")
        .update({ is_completed: !currentStatus })
        .eq("id", taskId);

      if (error) throw error;

      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, is_completed: !currentStatus } : t,
        ),
      );
    } catch (error: any) {
      Alert.alert("Błąd aktualizacji zadania", error.message);
    }
  };

  // Dodawanie wizyty bezpośrednio do kalendarza w telefonie (iOS / Android)
  const syncWithSystemCalendar = async (task: Task) => {
    try {
      // 1. Weryfikacja i prośba o uprawnienia zapisu do kalendarza urządzenia
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Brak dostępu",
          "Aplikacja potrzebuje uprawnień do kalendarza, aby zapisać wizytę.",
        );
        return;
      }

      // 2. Pobranie kalendarzy dostępnych w systemie operacyjnym
      const calendars = await Calendar.getCalendarsAsync(
        Calendar.EntityTypes.EVENT,
      );
      const defaultCalendar =
        calendars.find((cal) => cal.isPrimary) || calendars[0];

      if (!defaultCalendar) {
        Alert.alert(
          "Błąd systemowy",
          "Nie znaleziono aktywnego kalendarza w pamięci telefonu.",
        );
        return;
      }

      // Zabezpieczenie przed ponownym dodaniem tego samego wydarzenia
      if (task.system_calendar_event_id) {
        Alert.alert(
          "Informacja",
          "Ta wizyta została już wcześniej zsynchronizowana z Twoim telefonem.",
        );
        return;
      }

      // 3. Konfiguracja czasu trwania (domyślnie 1 godzina od daty rozpoczęcia)
      const startDate = new Date(task.due_time);
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
      const patientFullName = task.profiles
        ? `${task.profiles.first_name} ${task.profiles.last_name}`
        : "Niezdefiniowany";

      // 4. Utworzenie zdarzenia w kalendarzu telefonu
      const eventId = await Calendar.createEventAsync(defaultCalendar.id, {
        title: `VPharma: ${task.title}`,
        startDate,
        endDate,
        notes: `Pacjent: ${patientFullName}\nOpis wizyty: ${task.description || "Brak dodatkowych uwag."}`,
        timeZone: "Europe/Warsaw",
      });

      // 5. Zapisanie identyfikatora eventu z systemu w bazie Supabase
      const { error } = await supabase
        .from("tasks")
        .update({ system_calendar_event_id: eventId })
        .eq("id", task.id);

      if (error) throw error;

      // Aktualizacja widoku
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, system_calendar_event_id: eventId } : t,
        ),
      );

      Alert.alert(
        "Pomyślna synchronizacja",
        "Wizyta została pomyślnie dodana do kalendarza systemowego.",
      );
    } catch (error: any) {
      Alert.alert("Błąd kalendarza", error.message);
    }
  };

  const renderItem = ({ item }: { item: Task }) => {
    const taskDate = new Date(item.due_time).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    const patientName = item.profiles
      ? `${item.profiles.first_name} ${item.profiles.last_name}`
      : "Brak przypisania";

    return (
      <View
        style={[styles.taskCard, item.is_completed && styles.taskCompleted]}
      >
        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() => toggleTaskCompletion(item.id, item.is_completed)}
        >
          <Ionicons
            name={item.is_completed ? "checkbox" : "square-outline"}
            size={24}
            color={item.is_completed ? "#00C897" : "#64748B"}
          />
        </TouchableOpacity>

        <View style={styles.taskDetails}>
          <Text
            style={[styles.taskTitle, item.is_completed && styles.textCrossed]}
          >
            {item.title}
          </Text>
          <Text style={styles.patientName}>👤 Senior: {patientName}</Text>
          <Text style={styles.taskTime}>⏰ Planowana godzina: {taskDate}</Text>
        </View>

        <TouchableOpacity
          style={styles.syncButton}
          onPress={() => syncWithSystemCalendar(item)}
        >
          <Ionicons
            name="calendar"
            size={22}
            color={item.system_calendar_event_id ? "#00C897" : "#38BDF8"}
          />
          <Text
            style={[
              styles.syncText,
              item.system_calendar_event_id && { color: "#00C897" },
            ]}
          >
            {item.system_calendar_event_id ? "Dodano" : "Telefon"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00C897" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Dzisiejszy Harmonogram</Text>
        <TouchableOpacity onPress={fetchTasks} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={20} color="#38BDF8" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Brak zaplanowanych wizyt lub zadań na dziś.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#0F172A", // Ciemne tło zgodne z CaregiverCMS
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0F172A",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFF",
  },
  refreshBtn: {
    padding: 6,
    backgroundColor: "#1E293B",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  taskCard: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    alignItems: "center",
    borderLeftWidth: 4,
    borderLeftColor: "#38BDF8",
    borderWidth: 1,
    borderColor: "#334155",
  },
  taskCompleted: {
    borderLeftColor: "#00C897",
    opacity: 0.5,
  },
  checkboxContainer: {
    marginRight: 14,
  },
  taskDetails: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#FFF",
  },
  textCrossed: {
    textDecorationLine: "line-through",
    color: "#64748B",
  },
  patientName: {
    fontSize: 13,
    color: "#94A3B8",
    marginTop: 4,
  },
  taskTime: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
  },
  syncButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 14,
    borderLeftWidth: 1,
    borderLeftColor: "#334155",
    minWidth: 55,
  },
  syncText: {
    fontSize: 10,
    color: "#38BDF8",
    fontWeight: "600",
    marginTop: 4,
  },
  emptyText: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 30,
    fontSize: 14,
  },
});
