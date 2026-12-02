/**
 * The phone and opening hours the pages show: what the owner saved in the Pulse dashboard (pulse-app D67) when
 * there is something, otherwise the values in site.config.ts. Every page and component reads them from here.
 */
import { site } from "../site.config";
import { ownerHours, phoneNumber } from "./pulse-data";

export const phone = phoneNumber(site.phone);
const fromOwner = ownerHours();
/** Lines such as "Mon to Fri, 7am to 5pm". */
export const hoursLines: readonly string[] = fromOwner ?? site.hours.map((h) => h.label);
/** Structured hours for search engines: only the site's own, and only while the owner has not written different ones. */
export const structuredHours = fromOwner ? [] : site.hours;
