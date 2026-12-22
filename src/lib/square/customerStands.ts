import { Stand, getStands, getStandByLocationId } from "./locations";

// App-only availability. Keep Square configuration and staff/history intact.
export function isCustomerStand(stand: Stand): boolean {
  return stand.slot !== 1 && stand.locationId !== "06KYFX4ZMH3XB";
}
export async function getCustomerStands() {
  return (await getStands()).filter(isCustomerStand);
}
export async function getCustomerStand(locationId: string) {
  const stand = await getStandByLocationId(locationId);
  return stand && isCustomerStand(stand) ? stand : null;
}
