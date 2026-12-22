import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import {
  buildLocalDeliveryEstimate,
  DELIVERY_POLICY_FOOTNOTE,
  findNearestKigaliDestinationByCoords,
  KIGALI_DELIVERY_DESTINATIONS,
  matchKigaliDestination,
  type DeliveryEstimateResult,
  type KigaliDeliveryDestination,
} from "@/lib/kigali-delivery";
import type { SiteDocument } from "@/lib/site-config";

function resolvePublicEnv() {
  const url =
    process.env["SUPABASE_URL"] ||
    (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ||
    "";
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ||
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ||
    "";
  return { url, key };
}

function publicClient(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

const estimateSchema = z.object({
  address: z.string().trim().max(400).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  isWeddingCake: z.boolean().optional(),
});

async function reverseGeocodeKigali(lat: number, lng: number): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&zoom=16&addressdetails=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "TheRollingPinBakery/1.0 (https://therollingpin.rw)",
        "Accept-Language": "en",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    const addr = json.address ?? {};
    const parts = [
      addr["road"],
      addr["neighbourhood"],
      addr["suburb"],
      addr["quarter"],
      addr["city_district"],
      addr["county"],
      addr["city"] || addr["town"],
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : (json.display_name ?? null);
  } catch {
    return null;
  }
}

async function resolveActiveDeliveryRates(): Promise<KigaliDeliveryDestination[]> {
  const { url, key } = resolvePublicEnv();
  if (!url || !key) return KIGALI_DELIVERY_DESTINATIONS;
  try {
    const client = publicClient(url, key);
    const { data } = await client
      .from("site_documents" as never)
      .select("published_json")
      .eq("key", "main")
      .maybeSingle();
    const row = data as { published_json?: SiteDocument } | null;
    const saved = row?.published_json?.bespokeConfig?.deliveryDestinations;
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    // Use official default table
  }
  return KIGALI_DELIVERY_DESTINATIONS;
}

async function lookupZoneWithAi(
  query: string,
  rates: KigaliDeliveryDestination[],
  isWeddingCake: boolean,
): Promise<DeliveryEstimateResult | null> {
  const apiKey = process.env["OPENROUTER_API_KEY"]?.trim();
  if (!apiKey) return null;

  const compactTable = rates
    .map(
      (r) =>
        `${r.no}. ${r.destination} | ${r.district} | Zone ${r.zone} | ${r.priceMinRwf}-${r.priceMaxRwf} RWF`,
    )
    .join("\n");

  const systemPrompt = `You are a Kigali, Rwanda delivery zone researcher for The Rolling Pin Bakery & Atelier (located at 785 KK 785 St, Gikondo, opposite Imvugo Niyo Ngiro Clinic).
Given a customer's address or GPS description, determine which Kigali District (Nyarugenge, Kicukiro, Gasabo), Sector/Neighborhood, and official Zone (1, 2, 3, or 4) it belongs to using ONLY the official price list below.
Respond ONLY with strict JSON (no markdown fences):
{"matched":true|false,"destinationNo":"01"|"02"|...|null,"district":"Kicukiro"|"Gasabo"|"Nyarugenge"|"Outside Kigali","sectorOrArea":"string","zone":1|2|3|4|null,"explanation":"one concise sentence"}

OFFICIAL PRICE LIST:
${compactTable}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://therollingpin.rw",
        "X-Title": "The Rolling Pin Delivery Estimator",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        temperature: 0.1,
        max_tokens: 220,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Determine Kigali delivery zone for: ${query}` },
        ],
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = payload.choices?.[0]?.message?.content?.trim() ?? "";
    const jsonText = raw.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(jsonText) as {
      matched?: boolean;
      destinationNo?: string | null;
      district?: string;
      sectorOrArea?: string;
      zone?: 1 | 2 | 3 | 4 | null;
      explanation?: string;
    };

    const row = parsed.destinationNo ? rates.find((r) => r.no === parsed.destinationNo) : null;
    if (parsed.matched && row) {
      return {
        matched: true,
        destinationName: row.destination,
        district: parsed.district || row.district,
        sectorOrArea: parsed.sectorOrArea || row.destination.split("(")[0]!.trim(),
        zone: row.zone,
        priceMinRwf: row.priceMinRwf,
        priceMaxRwf: row.priceMaxRwf,
        priceLabel: isWeddingCake ? `Custom quote (standard ${row.priceLabel})` : row.priceLabel,
        source: "ai",
        explanation:
          parsed.explanation ||
          `Identified as ${row.destination} (${row.district} District, Zone ${row.zone}) — ${row.priceLabel}.`,
        requiresCustomQuote: isWeddingCake,
        resolvedAddress: query,
        policyNote: isWeddingCake
          ? "Wedding Cake: Custom delivery arrangements and charges apply depending on cake size, design, destination and transportation requirements."
          : DELIVERY_POLICY_FOOTNOTE,
      };
    }

    if (parsed.zone && [1, 2, 3, 4].includes(parsed.zone)) {
      const band =
        parsed.zone === 1
          ? { min: 1000, max: 2000, label: "1,000–2,000 RWF" }
          : parsed.zone === 4
            ? { min: 3000, max: 3500, label: "3,000–3,500 RWF" }
            : { min: 2000, max: 2500, label: "2,000–2,500 RWF" };
      return {
        matched: true,
        destinationName: parsed.sectorOrArea || query,
        district: parsed.district || "Kigali",
        sectorOrArea: parsed.sectorOrArea || query,
        zone: parsed.zone,
        priceMinRwf: band.min,
        priceMaxRwf: band.max,
        priceLabel: isWeddingCake ? `Custom quote (standard ${band.label})` : band.label,
        source: "ai",
        explanation:
          parsed.explanation ||
          `Estimated in ${parsed.district || "Kigali"} · Zone ${parsed.zone} (${band.label}).`,
        requiresCustomQuote: isWeddingCake,
        resolvedAddress: query,
        policyNote: DELIVERY_POLICY_FOOTNOTE,
      };
    }
  } catch {
    return null;
  }

  return null;
}

export const estimateKigaliDelivery = createServerFn({ method: "POST" })
  .validator(estimateSchema)
  .handler(async ({ data }): Promise<DeliveryEstimateResult> => {
    const isWedding = Boolean(data.isWeddingCake);
    const rates = await resolveActiveDeliveryRates();

    let resolvedAddress = (data.address ?? "").trim();
    let usedGps = false;

    if (typeof data.lat === "number" && typeof data.lng === "number") {
      usedGps = true;
      const geo = await reverseGeocodeKigali(data.lat, data.lng);
      if (geo) {
        resolvedAddress = geo;
      } else if (!resolvedAddress) {
        resolvedAddress = `GPS (${data.lat.toFixed(5)}, ${data.lng.toFixed(5)})`;
      }
    }

    if (!resolvedAddress) {
      return buildLocalDeliveryEstimate("", isWedding, rates);
    }

    // 1. Exact/alias table match first (instant & deterministic)
    const directMatch = matchKigaliDestination(resolvedAddress, rates);
    if (directMatch) {
      const local = buildLocalDeliveryEstimate(resolvedAddress, isWedding, rates);
      return {
        ...local,
        source: usedGps ? "gps_table" : "table",
        resolvedAddress,
        explanation: usedGps
          ? `GPS located you near ${directMatch.destination} (${directMatch.district} District, Zone ${directMatch.zone}) — ${directMatch.priceLabel}.`
          : local.explanation,
      };
    }

    // 1b. If GPS coordinates were shared, pinpoint exact nearest Kigali sector on our map
    if (usedGps && typeof data.lat === "number" && typeof data.lng === "number") {
      const nearest = findNearestKigaliDestinationByCoords(data.lat, data.lng, rates);
      if (nearest) {
        const d = nearest.destination;
        return {
          matched: true,
          destinationName: d.destination,
          district: d.district,
          sectorOrArea: d.destination.split("(")[0]!.trim(),
          zone: d.zone,
          priceMinRwf: d.priceMinRwf,
          priceMaxRwf: d.priceMaxRwf,
          priceLabel: isWedding ? `Custom quote (standard ${d.priceLabel})` : d.priceLabel,
          source: "gps_table",
          resolvedAddress,
          explanation: `GPS coordinates (${data.lat.toFixed(4)}, ${data.lng.toFixed(4)}) map to ${d.destination} in ${d.district} District · Zone ${d.zone} (~${nearest.distanceKm.toFixed(1)} km from sector center) — exact rate ${d.priceLabel}.`,
          requiresCustomQuote: isWedding,
          policyNote: isWedding
            ? "Wedding Cake: Custom delivery arrangements and charges apply depending on cake size, design, destination and transportation requirements."
            : DELIVERY_POLICY_FOOTNOTE,
        };
      }
    }

    // 2. AI district/sector/zone research using OpenRouter grounded strictly in official table
    const aiMatch = await lookupZoneWithAi(resolvedAddress, rates, isWedding);
    if (aiMatch) return aiMatch;

    // 3. Honest fallback asking for custom quotation
    return {
      ...buildLocalDeliveryEstimate(resolvedAddress, isWedding, rates),
      resolvedAddress,
    };
  });
