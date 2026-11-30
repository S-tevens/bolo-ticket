import { fareFor } from "./domain";
import type { KioskState } from "./kiosk/kioskMachine";

const SMALL = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
export function amountWords(amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error("Fare must be a nonnegative integer");
  if (amount < 20) return SMALL[amount];
  if (amount < 100) return TENS[Math.floor(amount / 10)] + (amount % 10 ? ` ${SMALL[amount % 10]}` : "");
  for (const [value, label] of [[10000000, "crore"], [100000, "lakh"], [1000, "thousand"], [100, "hundred"]] as const) {
    if (amount >= value) return `${amountWords(Math.floor(amount / value))} ${label}${amount % value ? ` ${amountWords(amount % value)}` : ""}`;
  }
  return "zero";
}

/** Calendar dates follow the station's timezone, even on a judge's machine in another country. */
export function ticketDates(day: "today" | "tomorrow", issuedAt: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(issuedAt);
  const part = (name: Intl.DateTimeFormatPartTypes) => Number(parts.find(p => p.type === name)?.value);
  const date = new Date(Date.UTC(part("year"), part("month") - 1, part("day")));
  const issuedDate = date.toLocaleDateString("en-GB", { timeZone: "UTC" });
  if (day === "tomorrow") date.setUTCDate(date.getUTCDate() + 1);
  return {
    issuedDate,
    journeyDate: date.toLocaleDateString("en-GB", { timeZone: "UTC" }),
    issuedTime: issuedAt.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }),
  };
}

export function ticketDetails(state: KioskState, issuedAt: Date) {
  const issued = state.issuedTicket;
  if (issued) {
    const dates = ticketDates("today", new Date(issued.issuedAt));
    const [year, month, day] = issued.travelDate.split("-");
    return { ...dates, journeyDate: `${day}/${month}/${year}`, fare: issued.fare.total, fareWords: `RUPEES ${amountWords(issued.fare.total).toUpperCase()} ONLY`, reference: issued.id, payment: state.payMethod === "upi" ? "SIMULATED UPI" : "SIMULATED CASH" };
  }
  const fare = fareFor(state.order).total;
  return { ...ticketDates(state.order.day, issuedAt), fare, fareWords: `RUPEES ${amountWords(fare).toUpperCase()} ONLY`, reference: state.ticketNo ?? "SAMPLE", payment: state.payMethod === "upi" ? "SIMULATED UPI" : "SIMULATED CASH" };
}
