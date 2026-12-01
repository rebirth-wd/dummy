/**
 * Clone-and-swap content: the lists that describe this client's trade. Content files may only use the values
 * listed here (the build fails on a typo), and the enquiry form, project filters and search are built from them.
 */

/** What a service or project is filed under: `category:` in services/*.md and projects/*.md. Shown title-cased. */
export const categories = ["kitchen", "bathroom", "ensuite", "laundry"] as const;

/** Optional second project filter: `style:` in projects/*.md. Leave the list empty if the trade has no such thing. */
export const styles: readonly string[] = ["modern", "hamptons", "japandi", "mid-century", "coastal", "queenslander"];

/** Groups for the "Where we work" list: `area:` in suburbs.yaml. */
export const areas = ["Inner north", "Inner south", "Inner west", "Bayside", "East"] as const;

/** Section headings on the FAQ page: `topic:` in faqs.yaml. */
export const faqTopics = ["Cost", "Process", "Design", "Trust"] as const;

/**
 * The site's own enquiry form (the fallback when Pulse cannot be reached). Keep these in step with the form
 * settings in the Pulse dashboard, which drive the widget.
 * A project whose `value` is a category shows that service's price range as the ballpark.
 * `sumOf` adds the ranges of several categories; `quickLabel` also puts the option in the home page chips.
 */
export const enquiryOptions = {
  projects: [
    { value: "kitchen", label: "Kitchen" },
    { value: "bathroom", label: "Bathroom" },
    { value: "ensuite", label: "Ensuite" },
    { value: "laundry", label: "Laundry" },
    { value: "kitchen-bathroom", label: "Kitchen + bathroom", sumOf: ["kitchen", "bathroom"], quickLabel: "Both" },
    { value: "other", label: "Something else" },
  ] as ReadonlyArray<{ value: string; label: string; sumOf?: readonly string[]; quickLabel?: string }>,
  budgets: ["Under $30k", "$30k to $50k", "$50k to $80k", "$80k to $120k", "Over $120k", "Not sure yet"] as readonly string[],
  timings: ["As soon as possible", "In 1 to 3 months", "In 3 to 6 months", "Just planning"] as readonly string[],
  /**
   * Questions a customer must answer: any of "budget", "timing", "suburb", "phone" (project, name, email and
   * consent always are). A form that asks real questions puts off people who are only selling to the business.
   * Tick the same ones under Settings in the Pulse dashboard.
   */
  required: ["budget", "timing"] as ReadonlyArray<"budget" | "timing" | "suburb" | "phone">,
};
