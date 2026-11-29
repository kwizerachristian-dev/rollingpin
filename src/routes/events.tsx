import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { submitCakeInquiry } from "@/lib/bakery-server";

export const Route = createFileRoute("/events")({
  head: () => ({
    meta: [
      { title: "Custom Cakes & Events — The Rolling Pin Bakery" },
      {
        name: "description",
        content: "Tell The Rolling Pin Bakery about your custom cake, wedding cake or event order.",
      },
    ],
  }),
  component: Events,
});

function Events() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const submitInquiry = useServerFn(submitCakeInquiry);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await submitInquiry({
        data: {
          cakeType: String(form.get("cakeType") ?? ""),
          eventDate: String(form.get("eventDate") ?? ""),
          servings: Number(form.get("servings") || 0) || undefined,
          preferredFlavor: String(form.get("flavour") ?? ""),
          designDescription: String(form.get("description") ?? ""),
          budget: String(form.get("budget") ?? ""),
          customerName: String(form.get("name") ?? ""),
          phone: String(form.get("phone") ?? ""),
          email: String(form.get("email") ?? ""),
        },
      });
      setSent(true);
      event.currentTarget.reset();
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "We could not send your enquiry. Please try again.",
      );
    }
  };
  return (
    <div className="pt-24">
      <section className="bg-paper">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-[0.8fr_1.2fr] md:px-10 md:py-28">
          <div>
            <p className="eyebrow text-brass">Custom cakes & events</p>
            <h1 className="mt-5 text-6xl leading-[0.95] md:text-8xl">
              Make room for something special.
            </h1>
            <p className="mt-8 text-lg leading-relaxed text-muted-foreground">
              Share the essentials and our bakery team will follow up with the right next step.
              Enquiries are stored securely for authorized follow-up; this is not a fake checkout.
            </p>
          </div>
          <form
            onSubmit={submit}
            className="grid gap-5 border hairline bg-background p-6 md:grid-cols-2 md:p-10"
          >
            {sent && (
              <div className="md:col-span-2 border border-brass bg-brass/10 p-4 text-sm">
                Thanks — your enquiry has been captured for follow-up.
              </div>
            )}
            {error && (
              <div
                role="alert"
                className="md:col-span-2 border border-destructive/40 bg-destructive/10 p-4 text-sm"
              >
                {error}
              </div>
            )}
            <label className="grid gap-2 text-sm">
              Your name
              <input required name="name" className="h-12 border bg-background px-3" />
            </label>
            <label className="grid gap-2 text-sm">
              Phone number
              <input required name="phone" type="tel" className="h-12 border bg-background px-3" />
            </label>
            <label className="grid gap-2 text-sm">
              Email (optional)
              <input name="email" type="email" className="h-12 border bg-background px-3" />
            </label>
            <label className="grid gap-2 text-sm">
              Event date
              <input
                required
                name="eventDate"
                type="date"
                className="h-12 border bg-background px-3"
              />
            </label>
            <label className="grid gap-2 text-sm">
              Cake type
              <select name="cakeType" className="h-12 border bg-background px-3">
                <option>Birthday or celebration cake</option>
                <option>Wedding cake</option>
                <option>Corporate or event cake</option>
                <option>Other custom order</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm">
              Number of servings
              <input
                name="servings"
                type="number"
                min="1"
                className="h-12 border bg-background px-3"
              />
            </label>
            <label className="grid gap-2 text-sm md:col-span-2">
              Preferred flavour
              <input
                name="flavour"
                className="h-12 border bg-background px-3"
                placeholder="e.g. chocolate, vanilla, fruit..."
              />
            </label>
            <label className="grid gap-2 text-sm md:col-span-2">
              Design description
              <textarea
                required
                name="description"
                rows={5}
                className="border bg-background p-3"
                placeholder="Tell us about colours, references and the feeling you want."
              />
            </label>
            <label className="grid gap-2 text-sm md:col-span-2">
              Budget (optional)
              <input name="budget" className="h-12 border bg-background px-3" />
            </label>
            <div className="md:col-span-2">
              <Button
                type="submit"
                className="eyebrow h-auto bg-primary px-7 py-4 text-primary-foreground hover:bg-brass hover:text-cocoa"
              >
                Send enquiry
              </Button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
