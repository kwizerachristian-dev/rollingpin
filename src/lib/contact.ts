// Chef Eric's published contact details — the single source of truth for
// anywhere on the site that shows an email address or phone number.
export const EMAIL = "chefericnorman@gmail.com";
export const PHONE = "+250787333729";
export const PHONE_DISPLAY = "+250 787 333 729";
export const WHATSAPP_NUMBER = "250787333729";
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
export const LOCATION_DEFAULT = "Kigali, Rwanda";
export const HOURS_DEFAULT = [
  { days: "Monday – Saturday", hours: "07:00 – 21:00" },
  { days: "Sunday", hours: "08:00 – 19:00" },
] as const;

export function buildWhatsAppOrderUrl(message: string): string {
  return `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
}
