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
 * `quickLabel` also puts the option in the home page chips.
 * This is the "get a quote" form. The other way in, a supply-only order at a listed price, is products.ts.
 */
export const enquiryOptions = {
  projects: [
    { value: "kitchen", label: "Kitchen" },
    { value: "bathroom", label: "Bathroom" },
    { value: "ensuite", label: "Ensuite" },
    { value: "laundry", label: "Laundry" },
    { value: "kitchen-bathroom", label: "Kitchen + bathroom", quickLabel: "Both" },
    { value: "other", label: "Something else" },
  ] as ReadonlyArray<{ value: string; label: string; quickLabel?: string }>,
  /**
   * Budget choices. Empty = the question is not asked (pulse-app D66): someone asking for a quote should not
   * have to guess the price first. List some here, and in the Pulse dashboard, to ask it.
   */
  budgets: [] as readonly string[],
  timings: ["As soon as possible", "In 1 to 3 months", "In 3 to 6 months", "Just planning"] as readonly string[],
  /**
   * Questions a customer must answer: any of "budget", "timing", "suburb", "phone" (project, name, email and
   * consent always are). A form that asks real questions puts off people who are only selling to the business.
   * With a Pulse site key, each deploy reads the ones ticked under Settings in the Pulse dashboard and uses those
   * instead (pulse-app D71); this list is the starting point and what a local build uses.
   */
  required: ["timing"] as ReadonlyArray<"budget" | "timing" | "suburb" | "phone">,
  /**
   * The business's own questions (pulse-app D69): each a choice from a list. They are set in the Pulse dashboard
   * (Settings, "Your own questions"), which is what the form on the site asks. Each deploy reads them from
   * Pulse, so the plain form (no JavaScript, or Pulse unreachable) asks them too with no edit here (pulse-app D71).
   * This list is what a local build, or a site with no Pulse site key, asks.
   * `projects`: asked only for those projects. Empty list = no extra questions.
   */
  questions: [
    { id: "layout", label: "Is the layout changing?", options: ["Same layout, new everything", "Moving plumbing or walls", "Not sure yet"] },
    { id: "home", label: "What kind of home is it?", options: ["House", "Townhouse", "Unit or apartment", "Queenslander", "New build", "Something else"] },
  ] as ReadonlyArray<{ id: string; label: string; options: readonly string[]; required?: boolean; projects?: readonly string[] }>,
};
