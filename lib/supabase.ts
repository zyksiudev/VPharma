// lib/supabase.ts
import { createClient } from "@supabase/supabase-js";
import "react-native-url-polyfill/auto";

// Pobieranie zmiennych środowiskowych z pliku .env
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_KEY;

// Zabezpieczenie na wypadek, gdyby zmienne nie zostały poprawnie wczytane
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Brak zmiennych środowiskowych Supabase w pliku .env!");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
