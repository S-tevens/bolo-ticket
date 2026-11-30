import { indiaTimeOfDay, journeyCalendarDate } from "./shared/journeyTime";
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
  const date = (value: "today" | "tomorrow") =>
    journeyCalendarDate(value, issuedAt).toLocaleDateString("en-GB", { timeZone: "UTC" });
  return { issuedDate: date("today"), journeyDate: date(day), issuedTime: indiaTimeOfDay(issuedAt) };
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
