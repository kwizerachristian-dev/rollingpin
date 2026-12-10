import { CheckCircle2, Clock, HeartHandshake, ShieldCheck, Truck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function WhyChooseUsBand() {
  const { t } = useI18n();
  const pillars = [
    { icon: ShieldCheck, title: t("home.why.1.title"), desc: t("home.why.1.desc") },
    { icon: HeartHandshake, title: t("home.why.2.title"), desc: t("home.why.2.desc") },
    { icon: CheckCircle2, title: t("home.why.3.title"), desc: t("home.why.3.desc") },
    { icon: Truck, title: t("home.why.4.title"), desc: t("home.why.4.desc") },
    { icon: Clock, title: t("home.why.5.title"), desc: t("home.why.5.desc") },
  ];

  return (
    <section className="border-y border-border bg-cream py-16 md:py-20">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="max-w-2xl">
          <p className="eyebrow text-[#8c6313]">{t("home.why.eyebrow")}</p>
          <h2 className="mt-2 font-display text-3xl text-[#281A17] sm:text-4xl">{t("home.why.title")}</h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-md border border-border bg-white p-5 shadow-2xs transition hover:border-gold"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-cream text-burgundy">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 font-display text-xl text-[#281A17]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#74645B]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
