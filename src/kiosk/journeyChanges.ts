import type { Order } from "../types";
export type JourneyField = "to" | "people" | "when" | "class";

/** Initial slot filling is not a correction; compare stable values, not translated labels. */
export function changedJourneyFields(previous: Order, next: Order): JourneyField[] {
  const fields: JourneyField[] = [];
  if (previous.dest && next.dest && previous.dest.code !== next.dest.code) fields.push("to");
  if (previous.total !== undefined && next.total !== undefined && previous.total !== next.total ||
      previous.adults !== undefined && next.adults !== undefined && previous.adults !== next.adults ||
      previous.children !== undefined && next.children !== undefined && previous.children !== next.children) fields.push("people");
  if (previous.dest && (previous.day !== next.day || previous.timePref !== next.timePref)) fields.push("when");
  if (previous.cls !== next.cls) fields.push("class");
  return fields;
}
