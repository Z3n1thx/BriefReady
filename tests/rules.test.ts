import { describe, expect, it } from "vitest";
import { analyze, outputs, supported, examples } from "../src/engine";
const fixtures = [
  [
    "clear",
    "A three-page salon website with booking.",
    "site:Confirmed:Work booking:Confirmed:Work method:Unclear",
  ],
  [
    "clear",
    "Build a café website with a menu and Google Maps.",
    "site:Confirmed:Work menu:Confirmed:Work map:Confirmed:Work",
  ],
  [
    "clear",
    "Website with a WhatsApp button. Launch by March 15.",
    "chat:Confirmed:Work date:Confirmed:Detail",
  ],
  [
    "clear",
    "Build a WordPress site with a contact form and a blog.",
    "platform:Confirmed:Detail form:Confirmed:Work blog:Confirmed:Work",
  ],
  ["vague", "Make a modern website ASAP.", "style:Unclear date:Unclear"],
  ["vague", "Maybe add a gallery to our website.", "gallery:Unclear"],
  [
    "vague",
    "Website with booking and maybe payments.",
    "booking:Confirmed:Work pay:Unclear",
  ],
  ["vague", "Could we include login?", "login:Unclear"],
  [
    "incomplete",
    "I need a website.",
    "pages:Missing text:Missing approval:Missing",
  ],
  ["incomplete", "A salon site with booking.", "method:Unclear date:Missing"],
  [
    "incomplete",
    "A five-page website. We will send the images.",
    "pages:Missing text:Missing",
  ],
  ["incomplete", "Build an online store.", "date:Missing approval:Missing"],
  ["negative", "A gym website. No online payments.", "pay:Confirmed:Exclusion"],
  ["negative", "A website without a blog.", "blog:Confirmed:Exclusion"],
  [
    "negative",
    "Skip booking and login.",
    "booking:Confirmed:Exclusion login:Confirmed:Exclusion",
  ],
  ["negative", "We don’t need a contact form.", "form:Confirmed:Exclusion"],
  ["conflict", "No payments. Collect a deposit online.", "pay:Unclear"],
  ["conflict", "Add booking. No booking.", "booking:Unclear"],
  ["conflict", "No blog. Add a blog.", "blog:Unclear"],
  ["conflict", "Add payments but skip payments.", "pay:Unclear"],
  ["general", "We need a logo.", "project:Confirmed:Work format:Missing"],
  [
    "general",
    "Design a poster by 7 June.",
    "project:Confirmed:Work date:Confirmed:Detail",
  ],
  ["general", "Please help me with this.", "project:Missing owner:Missing"],
  ["general", "A pitch deck ASAP.", "project:Confirmed:Work date:Unclear"],
];
describe("24 fictional requests", () => {
  it.each(fixtures)("%s — %s", (_, source, expected) => {
    const rows = analyze(source),
      result = outputs(rows, source);
    for (const spec of expected.split(" ")) {
      const [id, status, group] = spec.split(":");
      const row = rows.find((f) => f.id === id);
      expect(row?.status).toBe(status);
      if (group) expect(row?.group).toBe(group);
      if (status === "Unclear" || group === "Exclusion")
        expect(result.Checklist).not.toContain(row!.name);
    }
    expect(rows.every((f) => supported(f, source))).toBe(true);
    expect(result.Questions.split("\n\n").length).toBeLessThanOrEqual(5);
  });
});
it("uses the right source offsets for identical phrases", () => {
  const hits = analyze("Booking. Booking.").find(
    (f) => f.id === "booking",
  )!.quotes;
  expect(hits.map((q) => q.start)).toEqual([0, 9]);
});
it("does not put an invalid quote in the checklist", () => {
  expect(outputs(analyze("Add a blog."), "Add a form.").Checklist).toBe("");
});
it("separates obligations from tasks and keeps the decision open", () => {
  const s = examples["Salon website"],
    o = outputs(analyze(s), s);
  expect(o.Checklist.split("\n")).toHaveLength(3);
  expect(o.Checklist).not.toMatch(/photo|payment|approval|modern/i);
  expect(o.Brief).toContain("Client will supply the photos");
  expect(o.Questions.split("\n\n")).toHaveLength(5);
});
it("preserves both sides and prioritizes conflicts", () => {
  const s = examples["Conflicting payments"],
    a = analyze(s);
  expect(a.find((f) => f.id === "pay")?.quotes.map((q) => q.text)).toEqual([
    "No online payments",
    "Collect a deposit online",
  ]);
  expect(outputs(a, s).Questions.startsWith("1. Is the deposit")).toBe(true);
});
it("keeps a negative feature list out of scope", () => {
  const s = "A salon website. No booking, payments or login.";
  expect(outputs(analyze(s), s).Checklist).toBe("☐ Salon website");
});
it("records an explicit page list", () => {
  const s = "A three-page website. Pages: Home, Services and Contact.";
  expect(analyze(s).find((f) => f.id === "pages")?.status).toBe("Confirmed");
});
