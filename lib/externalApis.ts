import type { FoodItemRecord } from "@/lib/types";

export interface ImportedFoodCandidate {
  name: string;
  nameUk: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  barcode?: string;
  category: string;
  source: FoodItemRecord["source"];
}

function safeNumber(value: unknown) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export async function searchOpenFoodFacts(query: string) {
  const url = new URL("https://world.openfoodfacts.org/api/v2/search");
  url.searchParams.set("search_terms", query);
  url.searchParams.set(
    "fields",
    [
      "product_name",
      "product_name_en",
      "code",
      "categories",
      "nutriments",
      "brands"
    ].join(",")
  );
  url.searchParams.set("page_size", "10");
  url.searchParams.set("countries", "ua,en");

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`Open Food Facts request failed: ${response.status}`);
  }

  const json = (await response.json()) as {
    products?: Array<{
      product_name?: string;
      product_name_en?: string;
      code?: string;
      categories?: string;
      nutriments?: Record<string, unknown>;
      brands?: string;
    }>;
  };

  return (json.products ?? []).map<ImportedFoodCandidate>((product) => {
    const nutriments = product.nutriments ?? {};
    return {
      name: product.product_name_en ?? product.product_name ?? "Imported food",
      nameUk: product.product_name ?? product.product_name_en ?? "Імпортований продукт",
      caloriesPer100g:
        safeNumber(nutriments["energy-kcal_100g"]) || safeNumber(nutriments["energy-kcal"]),
      proteinPer100g: safeNumber(nutriments["proteins_100g"]),
      carbsPer100g: safeNumber(nutriments["carbohydrates_100g"]),
      fatPer100g: safeNumber(nutriments["fat_100g"]),
      fiberPer100g: safeNumber(nutriments["fiber_100g"]),
      barcode: product.code,
      category: product.categories ?? product.brands ?? "imported",
      source: "openfoodfacts"
    };
  });
}

export async function searchUSDA(query: string, apiKey = "DEMO_KEY") {
  const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
  url.searchParams.set("query", query);
  url.searchParams.set("pageSize", "10");
  url.searchParams.set("api_key", apiKey);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`USDA request failed: ${response.status}`);
  }

  const json = (await response.json()) as {
    foods?: Array<{
      description?: string;
      foodNutrients?: Array<{ nutrientName?: string; value?: number }>;
      gtinUpc?: string;
      foodCategory?: string;
    }>;
  };

  return (json.foods ?? []).map<ImportedFoodCandidate>((food) => {
    const nutrients = food.foodNutrients ?? [];
    const pick = (name: string) =>
      nutrients.find((entry) => entry.nutrientName === name)?.value ?? 0;
    return {
      name: food.description ?? "Imported food",
      nameUk: food.description ?? "Імпортований продукт",
      caloriesPer100g: pick("Energy"),
      proteinPer100g: pick("Protein"),
      carbsPer100g: pick("Carbohydrate, by difference"),
      fatPer100g: pick("Total lipid (fat)"),
      fiberPer100g: pick("Fiber, total dietary"),
      barcode: food.gtinUpc,
      category: food.foodCategory ?? "imported",
      source: "usda"
    };
  });
}
