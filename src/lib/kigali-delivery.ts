export interface KigaliDeliveryDestination {
  no: string;
  destination: string;
  aliases: string[];
  district: "Nyarugenge" | "Kicukiro" | "Gasabo";
  zone: 1 | 2 | 3 | 4;
  priceMinRwf: number;
  priceMaxRwf: number;
  priceLabel: string;
}

export interface KigaliZoneGuide {
  zone: 1 | 2 | 3 | 4;
  title: string;
  priceRangeLabel: string;
  summary: string;
}

export interface DeliveryPolicyItem {
  id: string;
  title: string;
  badge: string;
  description: string;
}

/**
 * Official The Rolling Pin Bakery & Atelier Kigali Delivery Price List.
 * Single source of truth used by /bespoke, /checkout, Admin, and AI Estimator.
 */
export const KIGALI_DELIVERY_DESTINATIONS: KigaliDeliveryDestination[] = [
  { no: "01", destination: "Nyamirambo (Biryogo, Mumena, Nyakabanda)", aliases: ["nyamirambo", "biryogo", "mumena", "nyakabanda", "cosmos", "tapis rouge"], district: "Nyarugenge", zone: 1, priceMinRwf: 2000, priceMaxRwf: 2000, priceLabel: "2,000 RWF" },
  { no: "02", destination: "Sonatube", aliases: ["sonatube", "sonatub"], district: "Kicukiro", zone: 1, priceMinRwf: 1500, priceMaxRwf: 1500, priceLabel: "1,500 RWF" },
  { no: "03", destination: "Gikondo", aliases: ["gikondo", "magerwa", "ecole les poussins", "les poussins", "kk 785", "imvugo"], district: "Kicukiro", zone: 1, priceMinRwf: 1000, priceMaxRwf: 1000, priceLabel: "1,000 RWF" },
  { no: "04", destination: "Kimisagara", aliases: ["kimisagara", "nyabugogo"], district: "Nyarugenge", zone: 1, priceMinRwf: 2000, priceMaxRwf: 2000, priceLabel: "2,000 RWF" },
  { no: "05", destination: "Rwezamenyo", aliases: ["rwezamenyo"], district: "Nyarugenge", zone: 1, priceMinRwf: 2000, priceMaxRwf: 2000, priceLabel: "2,000 RWF" },
  { no: "06", destination: "Muhima", aliases: ["muhima"], district: "Nyarugenge", zone: 1, priceMinRwf: 2000, priceMaxRwf: 2000, priceLabel: "2,000 RWF" },
  { no: "07", destination: "Gitega", aliases: ["gitega"], district: "Nyarugenge", zone: 1, priceMinRwf: 2000, priceMaxRwf: 2000, priceLabel: "2,000 RWF" },
  { no: "08", destination: "Kicukiro Centre", aliases: ["kicukiro centre", "kicukiro center", "kicukiro", "centre"], district: "Kicukiro", zone: 1, priceMinRwf: 1500, priceMaxRwf: 1500, priceLabel: "1,500 RWF" },
  { no: "09", destination: "Remera", aliases: ["remera", "gisimenti", "amaho", "amahoro", "rukiri", "chez lando", "airport road"], district: "Gasabo", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "10", destination: "Niboye", aliases: ["niboye"], district: "Kicukiro", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "11", destination: "Kagarama", aliases: ["kagarama"], district: "Kicukiro", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "12", destination: "Gatenga", aliases: ["gatenga"], district: "Kicukiro", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "13", destination: "Kacyiru", aliases: ["kacyiru", "kigali heights", "minagri", "embassy", "british high commission", "us embassy"], district: "Gasabo", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "14", destination: "Kimironko", aliases: ["kimironko", "kimironko market", "bibare", "zindiro"], district: "Gasabo", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "15", destination: "Kibagabaga", aliases: ["kibagabaga"], district: "Gasabo", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "16", destination: "Gisozi", aliases: ["gisozi", "memorial", "ulkk", "ulk"], district: "Gasabo", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "17", destination: "Nyarutarama", aliases: ["nyarutarama", "mtn centre", "mtn center", "golf", "kigali golf"], district: "Gasabo", zone: 2, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "18", destination: "Kanombe", aliases: ["kanombe", "kigali international airport", "airport", "kgl"], district: "Kicukiro", zone: 3, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "19", destination: "Gahanga", aliases: ["gahanga", "cricket stadium"], district: "Kicukiro", zone: 3, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "20", destination: "Kabeza", aliases: ["kabeza"], district: "Kicukiro", zone: 3, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "21", destination: "Nyarugunga", aliases: ["nyarugunga", "kamashashi"], district: "Kicukiro", zone: 3, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "22", destination: "Kinyinya", aliases: ["kinyinya", "batsinda"], district: "Gasabo", zone: 3, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "23", destination: "Gatsata", aliases: ["gatsata", "karuruma"], district: "Gasabo", zone: 3, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "24", destination: "Jabana", aliases: ["jabana"], district: "Gasabo", zone: 3, priceMinRwf: 2000, priceMaxRwf: 2500, priceLabel: "2,000–2,500 RWF" },
  { no: "25", destination: "Masaka", aliases: ["masaka", "cyimo"], district: "Kicukiro", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "26", destination: "Kabuga", aliases: ["kabuga"], district: "Gasabo", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "27", destination: "Ndera", aliases: ["ndera"], district: "Gasabo", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "28", destination: "Rusororo", aliases: ["rusororo", "intare arena"], district: "Gasabo", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "29", destination: "Bumbogo", aliases: ["bumbogo"], district: "Gasabo", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "30", destination: "Jali", aliases: ["jali"], district: "Gasabo", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "31", destination: "Kanyinya", aliases: ["kanyinya"], district: "Nyarugenge", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "32", destination: "Nduba", aliases: ["nduba"], district: "Gasabo", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "33", destination: "Rutunga", aliases: ["rutunga"], district: "Gasabo", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
  { no: "34", destination: "Mageragere", aliases: ["mageragere"], district: "Nyarugenge", zone: 4, priceMinRwf: 3000, priceMaxRwf: 3500, priceLabel: "3,000–3,500 RWF" },
];

export const KIGALI_ZONE_GUIDE: KigaliZoneGuide[] = [
  {
    zone: 1,
    title: "Zone 1",
    priceRangeLabel: "1,000–2,000 RWF",
    summary: "Gikondo, Sonatube, Kicukiro Centre and nearby Nyarugenge locations.",
  },
  {
    zone: 2,
    title: "Zone 2",
    priceRangeLabel: "2,000–2,500 RWF",
    summary: "Remera, Niboye, Kagarama, Gatenga, Kacyiru, Kimironko, Kibagabaga, Gisozi and Nyarutarama.",
  },
  {
    zone: 3,
    title: "Zone 3",
    priceRangeLabel: "2,000–2,500 RWF",
    summary: "Kanombe, Gahanga, Kabeza, Nyarugunga, Kinyinya, Gatsata and Jabana.",
  },
  {
    zone: 4,
    title: "Zone 4",
    priceRangeLabel: "3,000–3,500 RWF",
    summary: "Masaka, Kabuga, Ndera, Rusororo, Bumbogo, Jali, Kanyinya, Nduba, Rutunga and Mageragere.",
  },
];

export const DELIVERY_POLICY_ITEMS: DeliveryPolicyItem[] = [
  {
    id: "free-delivery",
    title: "Free Delivery",
    badge: "Eligible orders",
    description: "Eligible orders qualify for free delivery. Please confirm eligibility with our team when placing your order.",
  },
  {
    id: "wedding-cakes",
    title: "Wedding Cakes",
    badge: "Custom quote",
    description: "Custom delivery arrangements and charges apply depending on cake size, design, destination and transportation requirements.",
  },
  {
    id: "bulk-orders",
    title: "Bulk Orders",
    badge: "Special rates",
    description: "Special delivery rates and arrangements are available. Please contact our sales team.",
  },
  {
    id: "special-orders",
    title: "Special Orders",
    badge: "Personalised",
    description: "For wedding cakes, bulk orders and other special delivery requests, kindly speak to our staff or sales team for a personalised quotation.",
  },
];

export const DELIVERY_POLICY_FOOTNOTE =
  "Standard delivery prices may vary depending on package size, weight, exact destination and road conditions. Locations outside the listed areas may require a separate quotation.";

export interface DeliveryEstimateResult {
  matched: boolean;
  destinationName: string;
  district: string;
  sectorOrArea: string;
  zone: 1 | 2 | 3 | 4 | null;
  priceMinRwf: number;
  priceMaxRwf: number;
  priceLabel: string;
  source: "table" | "ai" | "gps_table" | "custom_quote";
  explanation: string;
  requiresCustomQuote: boolean;
  resolvedAddress: string;
  policyNote: string;
}

/**
 * Fast deterministic matcher against the official 34-row Kigali price list.
 * Checks aliases and destination titles, preferring the longest specific match.
 */
export function matchKigaliDestination(
  rawText: string,
  customList: KigaliDeliveryDestination[] = KIGALI_DELIVERY_DESTINATIONS,
): KigaliDeliveryDestination | null {
  const clean = rawText.toLowerCase().trim();
  if (!clean) return null;

  // Common Kigali neighborhoods mapping to official rows
  const extraHints: Array<{ needle: string; no: string }> = [
    { needle: "kimihurura", no: "13" }, // Adjacent to Kacyiru / Zone 2
    { needle: "kiyovu", no: "06" }, // Central Nyarugenge / Muhima-Gitega band
    { needle: "cbd", no: "06" },
    { needle: "city center", no: "06" },
    { needle: "town", no: "06" },
    { needle: "kigali convention", no: "13" },
    { needle: "kcc", no: "13" },
    { needle: "nyarugenge", no: "04" },
    { needle: "gasabo", no: "09" },
  ];

  let best: { item: KigaliDeliveryDestination; score: number } | null = null;

  for (const item of customList) {
    const terms = [item.destination.split("(")[0]!.trim().toLowerCase(), ...item.aliases];
    for (const term of terms) {
      if (term.length >= 3 && clean.includes(term)) {
        const score = term.length + (term === item.destination.toLowerCase() ? 50 : 10);
        if (!best || score > best.score) {
          best = { item, score };
        }
      }
    }
  }

  if (best) return best.item;

  for (const hint of extraHints) {
    if (clean.includes(hint.needle)) {
      const found = customList.find((d) => d.no === hint.no);
      if (found) return found;
    }
  }

  return null;
}

export function buildLocalDeliveryEstimate(
  locationText: string,
  isWeddingCake = false,
  customList: KigaliDeliveryDestination[] = KIGALI_DELIVERY_DESTINATIONS,
): DeliveryEstimateResult {
  const match = matchKigaliDestination(locationText, customList);
  const policyNote = isWeddingCake
    ? "Wedding Cake: Custom delivery arrangements and charges apply depending on cake size, design, destination and transportation requirements."
    : DELIVERY_POLICY_FOOTNOTE;

  if (match) {
    return {
      matched: true,
      destinationName: match.destination,
      district: match.district,
      sectorOrArea: match.destination.split("(")[0]!.trim(),
      zone: match.zone,
      priceMinRwf: match.priceMinRwf,
      priceMaxRwf: match.priceMaxRwf,
      priceLabel: isWeddingCake ? `Custom quote (standard ${match.priceLabel})` : match.priceLabel,
      source: "table",
      explanation: isWeddingCake
        ? `Located in ${match.destination} (${match.district} District, Zone ${match.zone}). Standard courier rate is ${match.priceLabel}; wedding cakes receive custom temperature-controlled transport confirmation.`
        : `Matched to ${match.destination} (${match.district} District, Zone ${match.zone}) — official rate ${match.priceLabel}.`,
      requiresCustomQuote: isWeddingCake,
      resolvedAddress: locationText.trim() || match.destination,
      policyNote,
    };
  }

  return {
    matched: false,
    destinationName: locationText.trim() || "Unspecified destination",
    district: "Outside listed Kigali areas",
    sectorOrArea: locationText.trim() || "Custom area",
    zone: null,
    priceMinRwf: 0,
    priceMaxRwf: 0,
    priceLabel: "Custom quotation",
    source: "custom_quote",
    explanation:
      "This address was not matched automatically to our 34 listed Kigali destinations. Our team will confirm a personalised delivery quotation (typically 1,000–3,500 RWF inside Kigali).",
    requiresCustomQuote: true,
    resolvedAddress: locationText.trim(),
    policyNote,
  };
}
