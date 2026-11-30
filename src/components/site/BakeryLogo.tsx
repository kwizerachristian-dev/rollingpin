import logo from "@/assets/branding/rolling-pin-logo.png";
import { cn } from "@/lib/utils";

export function BakeryLogo({ className }: { className?: string }) {
  return (
    <img
      src={logo}
      alt="The Rolling Pin Bakery"
      width={1270}
      height={978}
      className={cn("shrink-0 object-contain", className)}
    />
  );
}