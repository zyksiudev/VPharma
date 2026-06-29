// src/app/index.tsx
import { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

import ActionButtons from "../../components/ActionButtons";
import Auth from "../../components/Auth";
import CaregiverCMS from "../../components/CaregiverCMS";
import MainHeader from "../../components/MainHeader";
import NotificationContent from "../../components/NotificationContent";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Sprawdź sesję przy starcie
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (s) fetchUserRole(s.user.id);
      else setLoading(false);
    });

    // 2. Słuchaj zmian stanu (logowanie/wylogowanie)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) fetchUserRole(s.user.id);
      else {
        setRole(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Funkcja pobierająca rolę z tabeli profiles
  async function fetchUserRole(userId: string) {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (!error && data) setRole(data.role);
    setLoading(false);
  }

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#1A73E8" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#1A1F2C" />
      <View style={styles.globalContainer}>
        {!session ? (
          <View style={styles.authWrapper}>
            <Auth />
          </View>
        ) : role === "opiekun" ? (
          <CaregiverCMS />
        ) : (
          <View style={styles.appWrapper}>
            <MainHeader />
            <NotificationContent />
            <ActionButtons />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#1A1F2C" },
  globalContainer: { flex: 1, backgroundColor: "#1A1F2C" },
  loader: {
    flex: 1,
    backgroundColor: "#1A1F2C",
    justifyContent: "center",
    alignItems: "center",
  },
  appWrapper: {
    flex: 1,
    width: "100%",
    maxWidth: 500,
    backgroundColor: "#F8F9FA",
    alignSelf: "center",
  },
  authWrapper: {
    flex: 1,
    width: "100%",
    maxWidth: 450,
    justifyContent: "center",
    alignSelf: "center",
  },
});
