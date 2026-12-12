// The Rolling Pin Bakery — Official Contact, WhatsApp & Store Pickup Constants
export const EMAIL = "chefericnorman@gmail.com";
export const PHONE = "+250787333729";
export const PHONE_DISPLAY = "+250 787 333 729";

// Single official WhatsApp ordering number everywhere
export const WHATSAPP_PHONE = "+250783354419";
export const WHATSAPP_NUMBER = "250783354419";
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;

// Official Store & Customer Pickup Location
export const PICKUP_ADDRESS = "785 KK 785 St";
export const PICKUP_LANDMARK = "At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic";
export const PICKUP_FULL = `${PICKUP_ADDRESS} — ${PICKUP_LANDMARK}`;
export const LOCATION_DEFAULT = `${PICKUP_ADDRESS}, Gikondo, Kigali, Rwanda`;
export const MAPS_URL_DEFAULT =
  "https://www.google.com/maps/search/?api=1&query=785+KK+785+St+Gikondo+Kigali+Rwanda";

export const AVAILABILITY_BADGE = "24 Hours a Day, 7 Days a Week – 24/7";
export const HOURS_DEFAULT = [
  { days: "Online Store & Ordering", hours: "24 Hours / 7 Days (24/7)" },
  { days: "Gikondo Pickup & Kitchen", hours: "07:00 – 21:00 Daily" },
] as const;

export function buildWhatsAppOrderUrl(message: string, customWhatsappNumber?: string): string {
  const digits = (customWhatsappNumber || WHATSAPP_NUMBER).replace(/[^\d]/g, "") || WHATSAPP_NUMBER;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
