import logo from "@/assets/branding/rolling-pin-logo.png";
import { cn } from "@/lib/utils";

export function BakeryLogo({
  className,
  surface = "light",
}: {
  className?: string;
  surface?: "light" | "dark";
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center transition-colors duration-300",
        surface === "dark" && "rounded-sm bg-white/95 px-2.5 py-1 shadow-sm ring-1 ring-black/15",
      )}
    >
      <img
        src={logo}
        alt="The Rolling Pin Bakery"
        width={1270}
        height={978}
        className={cn("shrink-0 object-contain", className)}
      />
    </span>
  );
}
