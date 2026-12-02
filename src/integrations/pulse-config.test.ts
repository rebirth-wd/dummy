import { describe, expect, it } from "vitest";
import { pulseConfig } from "../content/pulse.config";
import { configProblems } from "./pulse-config";

describe("this site's Pulse config", () => {
  it("has no mistakes", () => {
    expect(configProblems(pulseConfig)).toEqual([]);
    // Plain data only: it is published as JSON.
    expect(JSON.parse(JSON.stringify(pulseConfig))).toEqual(pulseConfig);
  });
  it.each([
    [{ version: 2 }, "version must be 1"],
    [{ version: 1, slots: [{ key: "Banner", label: "B", type: "text" }] }, 'slots: "Banner" is not a valid key'],
    [{ version: 1, slots: [{ key: "a", label: "A", type: "text" }, { key: "a", label: "B", type: "text" }] }, 'slots: two fields are called "a"'],
    [{ version: 1, slots: [{ key: "a", label: "A", type: "select" }] }, "slots.a: a select field needs its choices"],
    [{ version: 1, collections: [{ key: "faqs", fields: [] }, { key: "faqs", fields: [] }] }, 'collections: two collections are called "faqs"'],
    [{ version: 1, collections: [{ key: "faqs" }] }, "collections.faqs.fields must be a list"],
  ])("catches %j", (config, problem) => {
    expect(configProblems(config)).toContain(problem);
  });
});
