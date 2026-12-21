// Customer display labels requested by Matt. Keyed by Square location ID so
// branding changes cannot reroute an order. Staff and Square accounting names
// stay unchanged. Mock IDs mirror the same labels for safe local previews.
const FAN_STAND_NAME_OVERRIDES: Record<string, string> = {
  LOC_MOCK_2: "MrMr Pizza & Fried Chicken",
  LOC_MOCK_3: "Salty’s Dogs & Hoagies",
  LOC_MOCK_4: "Fan Deck Bar",
  "06KYFX4ZMH3XB": "Concession 1", // Square: SOFMC Concession 1
  LARSXNSYK7Z6G: "MrMr Pizza & Fried Chicken", // Square: SOFMC Concession 2
  L21YPQA79XH0J: "Salty’s Dogs & Hoagies", // Square: SOFMC Concession 3
  LZQZQS9G9XF1M: "Fan Deck Bar", // Square: SOFMC ReMax Fan Deck
};

/** The name a fan should see for a stand. Falls back to Square's own name. */
export function fanStandName(locationId: string, squareName: string): string {
  const override = FAN_STAND_NAME_OVERRIDES[locationId];
  if (override) return override;
  // Unlisted stand: use Square's name, minus the venue prefix a fan does not
  // need to read on every row.
  return squareName.replace(/^SOFMC\s+/i, "").trim() || squareName;
}
