import { afterEach, describe, expect, it, vi } from "vitest";
import { enquiryOptions } from "../content/options";

/** enquiry.ts with src/content/pulse-data.json as a build would have written it. */
async function enquiryBuiltWith(data: unknown) {
  vi.resetModules();
  vi.doMock("../content/pulse-data.json", () => ({ default: data }));
  return import("./enquiry");
}
afterEach(() => vi.doUnmock("../content/pulse-data.json"));

const project = enquiryOptions.projects[0]!.value;
const other = enquiryOptions.projects[1]?.value;
const filled = { project, timing: enquiryOptions.timings[0] ?? "", budget: enquiryOptions.budgets[0] ?? "", suburb: "Sampleton", name: "Pat Lee", email: "pat@example.com", phone: "0400 000 000", consent: "on" };

describe("the plain form follows the Pulse dashboard (pulse-app D71)", () => {
  it("with nothing read from Pulse, options.ts decides", async () => {
    const e = await enquiryBuiltWith({ slots: {}, collections: {} });
    expect(e.questionOptions).toEqual(enquiryOptions.questions);
    for (const f of ["suburb", "phone"] as const) expect(e.isRequired(f)).toBe(enquiryOptions.required.includes(f));
  });
  it("asks the questions and compulsory answers the build read from Pulse, not the ones in options.ts", async () => {
    const questions = [
      { id: "from_pulse", label: "Set in the dashboard?", options: ["Yes", "No"], required: true },
      ...(other ? [{ id: "elsewhere", label: "Only for another project?", options: ["Yes", "No"], required: true, projects: [other] }] : []),
    ];
    const e = await enquiryBuiltWith({ slots: {}, collections: {}, form: { required: ["suburb", "phone"], questions } });
    expect(e.questionOptions).toEqual(questions);
    expect(e.isRequired("suburb")).toBe(true);
    expect(e.isRequired("phone")).toBe(true);

    const missing = e.validateEnquiry({ ...filled, suburb: "", phone: "" });
    expect(missing.ok).toBe(false);
    expect(Object.keys(missing.ok ? {} : missing.errors).sort()).toEqual(["phone", "q_from_pulse", "suburb"]);

    const sent = e.validateEnquiry({ ...filled, q_from_pulse: "Yes" });
    expect(sent.ok && sent.data.answers).toEqual({ from_pulse: "Yes" });
  });
});
