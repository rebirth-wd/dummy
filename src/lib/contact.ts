/**
 * The contact details the pages show: what the owner saved in the Pulse dashboard (pulse-app D67, D73) when there
 * is something, otherwise the values in site.config.ts. Every page and component reads them from here.
 */
import { site } from "../site.config";
import { specialLine } from "./hours";
import { emailAddress, ownerHours, phoneNumber, socialLinks } from "./pulse-data";

export const phone = phoneNumber(site.phone);
export const email = emailAddress(site.email);
/** Social profiles by network name, e.g. { instagram: "https://www.instagram.com/handle" }. */
export const socials = socialLinks(site.socials);

/** Today in the business's time zone, as the site is built. */
const today = new Date().toLocaleDateString("en-CA", { timeZone: site.region.timeZone });
const fromOwner = ownerHours(today);
/** Lines such as "Monday to Friday: 7 am to 5 pm". */
export const hoursLines: readonly string[] = fromOwner?.lines ?? site.hours.map((h) => h.label);
/** Public holidays and other dated changes still to come, as lines. Only an owner sets them. */
export const specialHoursLines: readonly string[] = (fromOwner?.special ?? []).map(specialLine);
/** Structured hours for search engines. */
export const structuredHours: ReadonlyArray<{ days: readonly string[]; opens: string; closes: string }> = fromOwner?.structured ?? site.hours;
/** Dated changes for search engines. A closed day opens and closes at 00:00, as schema.org asks. */
export const specialHours = (fromOwner?.special ?? []).map((s) => ({ date: s.date, opens: s.opens ?? "00:00", closes: s.closes ?? "00:00" }));
