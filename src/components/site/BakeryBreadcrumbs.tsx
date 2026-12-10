import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface CrumbItem {
  label: string;
  to?: string | undefined;
}

export function BakeryBreadcrumbs({ items, onDark = false }: { items: CrumbItem[]; onDark?: boolean }) {
  const { t } = useI18n();
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs">
      <Link
        to="/"
        className={onDark ? "text-ivory/80 hover:text-gold-warm" : "text-muted-foreground hover:text-burgundy"}
      >
        {t("nav.home")}
      </Link>
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <ChevronRight className="size-3 opacity-60" />
          {item.to ? (
            <Link
              to={item.to}
              className={onDark ? "text-ivory/80 hover:text-gold-warm" : "text-muted-foreground hover:text-burgundy"}
            >
              {item.label}
            </Link>
          ) : (
            <span className={onDark ? "font-medium text-gold-warm" : "font-medium text-burgundy"}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
