import { createServerFn } from "@tanstack/react-start";

export type CakeInquiryInput = {
  cakeType: string;
  eventType?: string;
  eventDate?: string;
  servings?: number;
  preferredFlavor?: string;
  designDescription: string;
  budget?: string;
  customerName: string;
  phone: string;
  email?: string;
};

export const submitCakeInquiry = createServerFn({ method: "POST" })
  .validator((data: CakeInquiryInput) => data)
  .handler(async ({ data }) => {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_KEY;
    if (!url || !key) {
      throw new Error("The bakery enquiry service is not configured yet.");
    }

    const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/custom_cake_inquiries`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        cake_type: data.cakeType,
        event_type: data.eventType ?? null,
        event_date: data.eventDate || null,
        servings: data.servings || null,
        preferred_flavor: data.preferredFlavor || null,
        design_description: data.designDescription,
        budget: data.budget || null,
        customer_name: data.customerName,
        phone: data.phone,
        email: data.email || null,
      }),
    });

    if (!response.ok) {
      throw new Error(`Supabase enquiry submission failed (${response.status}).`);
    }
    return { success: true };
  });
