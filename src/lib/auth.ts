export const authDestinations = ["/", "/shop", "/account", "/checkout", "/admin"] as const;
export type AuthDestination = (typeof authDestinations)[number];

export function safeAuthDestination(value: string | undefined): AuthDestination {
  return authDestinations.find((destination) => destination === value) ?? "/account";
}
