import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type DisplayCurrency = "RWF" | "USD";

const CURRENCY_STORAGE_KEY = "rolling-pin-currency-v1";
const RWF_PER_USD = 1380;

interface CurrencyContextValue {
  currency: DisplayCurrency;
  setCurrency: (next: DisplayCurrency) => void;
  formatPrice: (rwfAmount: number) => string;
  formatDual: (rwfAmount: number) => { primary: string; secondary: string };
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function formatRwfAmount(value: number): string {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} RWF`;
}

export function formatUsdAmount(rwfValue: number): string {
  const usd = rwfValue / RWF_PER_USD;
  return `$${usd.toFixed(usd >= 100 ? 0 : 2)}`;
}

export function formatMoney(rwfAmount: number, currency: DisplayCurrency = "RWF"): string {
  return currency === "USD" ? formatUsdAmount(rwfAmount) : formatRwfAmount(rwfAmount);
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>("RWF");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved === "USD" || saved === "RWF") {
        setCurrencyState(saved);
      }
    } catch {
      // Ignore storage access issues
    }
  }, []);

  function setCurrency(next: DisplayCurrency) {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Ignore storage write issues
    }
  }

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        formatPrice: (rwf) => formatMoney(rwf, currency),
        formatDual: (rwf) => ({
          primary: formatMoney(rwf, currency),
          secondary: currency === "RWF" ? formatUsdAmount(rwf) : formatRwfAmount(rwf),
        }),
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "RWF",
      setCurrency: () => {},
      formatPrice: formatRwfAmount,
      formatDual: (rwf) => ({
        primary: formatRwfAmount(rwf),
        secondary: formatUsdAmount(rwf),
      }),
    };
  }
  return ctx;
}
