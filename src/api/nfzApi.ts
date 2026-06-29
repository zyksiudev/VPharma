import { Platform } from "react-native";

export interface NfzMedicine {
  id: string;
  name: string;
  substance: string;
}

export async function getDetailedMedicine(
  page = 1,
  pageSize = 10,
): Promise<NfzMedicine[]> {
  const validatedPage = page < 1 ? 1 : page;
  const validatedPageSize = pageSize < 1 ? 10 : pageSize;

  // MOCKOWANIE DLA WEB (działa bez CORS)
  if (Platform.OS === "web") {
    return [
      {
        id: "1",
        name: "Program leczenia raka piersi",
        substance: "Trastuzumabum",
      },
      {
        id: "2",
        name: "Program leczenia stwardnienia rozsianego",
        substance: "Dimethylis fumaras",
      },
    ];
  }

  // ADRES API
  const url = `https://api.nfz.gov.pl/app-stat-api-pl/drug-costs-by-drug-program-and-active-substance?page=${validatedPage}&limit=${validatedPageSize}&format=json`;

  try {
    const controller = new AbortController();
    // Ustawienie timeoutu na 15 sekund (wartość bezpieczna dla API NFZ)
    const id = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(id);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const json = await response.json();

    // Sprawdzenie czy mamy tablicę w json.data
    if (!json || !Array.isArray(json.data)) {
      return [];
    }

    return json.data.map((item: any, index: number) => {
      // Bezpieczne wyciąganie atrybutów
      const attr = item.attributes || {};

      return {
        id:
          attr["active-substance-code"]?.toString() ||
          `substance-${validatedPage}-${index}`,
        name: attr["drug-program-name"] || "Brak nazwy programu",
        substance: attr["active-substance-name"] || "Brak substancji",
      };
    });
  } catch (error: any) {
    if (error.name === "AbortError") {
      console.error("Zapytanie do API NFZ przekroczyło czas oczekiwania.");
    } else {
      console.error("Błąd pobierania z NFZ:", error.message);
    }
    return [];
  }
}
