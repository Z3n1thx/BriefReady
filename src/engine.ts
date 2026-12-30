export const examples = {
  "Salon website":
    "We need a three-page salon website with booking and a WhatsApp button. We’ll supply the photos. No online payments. Make it modern and launch ASAP.",
  "Café launch":
    "Build a café website with a menu, contact form and Google Maps. We’ll provide text and photos. Maybe add a gallery. Launch by 15 March.",
  "Conflicting payments":
    "We need a salon website with online booking. No online payments. Collect a deposit online. Our team will send the images.",
  "Logo design":
    "We need a logo for a new pottery studio. Maybe include an icon. We need it by June 4.",
};
export const labels = ["Confirmed", "Unclear", "Missing"] as const;
export const groups = ["Work", "Client duty", "Exclusion", "Detail"] as const;
export type Group = (typeof groups)[number];
export type Quote = { start: number; text: string };
export type Finding = {
  id: string;
  name: string;
  status: (typeof labels)[number];
  group: Group;
  quotes: Quote[];
  question: string;
  reason: string;
  rank: number;
  reply?: string;
};
export const quote = (start: number, text: string) => ({ start, text });
export function supported(f: Finding, source: string) {
  if (f.status === "Missing") return !f.quotes.length && !f.reply;
  if (f.reply?.trim()) return true;
  return (
    f.quotes.length > 0 &&
    f.quotes.every(
      (q) =>
        q.text.trim() &&
        q.start >= 0 &&
        source.slice(q.start, q.start + q.text.length) === q.text,
    )
  );
}
const features: [string, RegExp, string][] = [
  [
    "booking",
    /\b(?:(?:online|appointment|live|instant) )?(?:bookings?|reservations?|appointment scheduling|book (?:a |an )?(?:slot|time|appointments?|tables?|classes?))\b/i,
    "Booking",
  ],
  [
    "pay",
    /\b(?:(?:online|card|digital) )?(?:payments?|deposits?|checkout|pay online|stripe|paypal|razorpay)\b/i,
    "Online payments",
  ],
  ["chat", /\bwhats\s?app(?: (?:button|link|chat))?\b/i, "WhatsApp"],
  [
    "form",
    /\b(?:contact|enquiry|inquiry|lead|feedback|request) forms?\b/i,
    "Contact form",
  ],
  [
    "shop",
    /\b(?:e-?commerce|online (?:shop|store)|shopping cart|product catalog(?:ue)?)\b/i,
    "Store",
  ],
  ["gallery", /\b(?:photo |image )?galler(?:y|ies)\b/i, "Gallery"],
  ["map", /\b(?:google )?maps?\b/i, "Map"],
  ["menu", /\b(?:food |pdf )?menu\b/i, "Menu"],
  ["blog", /\bblog\b/i, "Blog"],
  [
    "login",
    /\b(?:user accounts?|sign[- ]?up|log[- ]?in|registration)\b/i,
    "Accounts",
  ],
  [
    "email",
    /\b(?:(?:email|sms) )?(?:notifications?|reminders?|alerts?|confirmations?)\b/i,
    "Notifications",
  ],
  ["reviews", /\b(?:testimonials?|reviews?)\b/i, "Reviews"],
  ["seo", /\b(?:seo|search engine optimi[zs]ation)\b/i, "SEO"],
  ["responsive", /\b(?:responsive|mobile[- ]friendly)\b/i, "Responsive layout"],
  ["newsletter", /\bnewsletter(?: sign[- ]?up)?\b/i, "Newsletter"],
  ["faq", /\bFAQs?\b/i, "FAQ"],
  [
    "integration",
    /\b(?:chatbot|live chat|social media links?|analytics|CMS|dashboard|portfolio|video|icon)\b/i,
    "Feature",
  ],
];
const count =
  /\b(?:\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|single)[ -]pages?\b/i;
const site =
  /\b(?:(?:[a-zÀ-ž]+[ -])?(?:website|web site|web app|webpage|site)|landing page|online store|web design|e-?commerce)\b/i;
const date =
  /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?|\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: \d{4})?|\d{1,4}[-/]\d{1,2}[-/]\d{1,4})\b/i;
const uncertain =
  /\b(?:maybe|might|could|optional(?:ly)?|consider(?:ing)?|possibly|if possible|ideally|unsure|not sure|perhaps|would like to explore|later|tbd|around|roughly|either|potentially|not only)\b/i;
const negative =
  /\b(?:no|not|never|without|exclude|excluding|avoid|except|skip|remove|unnecessary|don['’]t|won['’]t|cannot|can['’]t|doesn['’]t)\b/i;
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

// Split on language boundaries without losing the offsets of the original text.
// Thousands separators, decimal points and the comma before a year are data.
function* clauses(sentence: string) {
  let start = 0;
  for (const sep of sentence.matchAll(/,|\b(?:but|however|yet)\b/gi)) {
    const end = sep.index!;
    const before = sentence.slice(start, end);
    const after = sentence.slice(end + sep[0].length);
    if (sep[0] === ",") {
      if (/\d$/.test(before) && /^\d/.test(after)) continue;
      if (date.test(before) && /^\s*\d{4}\b/.test(after)) continue;
      // A qualifier can cover several features, until another instruction starts.
      if (
        (negative.test(before) ||
          uncertain.test(before) ||
          /\bare (?:optional|not needed|not required)\b/i.test(after)) &&
        !/^\s*(?:but|however|yet|just|only|instead|please|we|i|you|our|add|include|collect|offer|launch|build|create|show|need|allow|enable|use|no|skip|maybe|the client)\b/i.test(
          after,
        )
      )
        continue;
    }
    if (before.trim())
      yield { text: before.trim(), offset: start + before.search(/\S/) };
    start = end + sep[0].length;
  }
  const last = sentence.slice(start);
  if (last.trim())
    yield { text: last.trim(), offset: start + last.search(/\S/) };
}

export function analyze(source: string) {
  const rows: Finding[] = [];
  const assetOnly =
    /\b(?:logo|banner|illustration|video|poster)(?: design)? for (?:my |the |our |a )?(?:[\w-]+ )?(?:website|site)\b/i.test(
      source,
    ) &&
    !/\b(?:build|redesign|develop|launch)\b.{0,24}\b(?:website|site)\b/i.test(
      source,
    );
  const web = !assetOnly && (site.test(source) || count.test(source));
  function missing(id: string, name: string, question: string, rank: number) {
    if (!rows.some((r) => r.id === id))
      rows.push({
        id,
        name,
        question,
        rank,
        status: "Missing",
        group: "Detail",
        quotes: [],
        reason: "No supporting phrase in the request.",
      });
  }
  for (const part of source.matchAll(/(?:[^.!?;\n]|(?<=\d)\.(?=\d))+[?]?/g)) {
    const sentence = part[0];
    for (const { text: raw, offset } of clauses(sentence)) {
      const base = part.index! + offset;
      function add(
        id: string,
        name: string,
        phrase: string,
        group: Group = "Work",
        question = "Should we include " +
          name.toLowerCase() +
          ", and how should it work?",
        rank = 2,
        vague = false,
        position = raw.indexOf(phrase),
      ) {
        if (!phrase || position < 0) return;
        const lead = raw.slice(0, position);
        const tail = raw.slice(position + phrase.length);
        const ctx =
          lead
            .split(/\b(?:with|add|include|also|plus|we need|we want)\b/i)
            .pop() || "";
        // A plural predicate can qualify the whole list, including the first item.
        const sharedModifier =
          /^(?:,|\s+(?:and|or)\s)[\w ,&-]{1,160}?\bare (optional|not needed|not required|excluded)\b/i.exec(
            tail,
          );
        const shared = sharedModifier?.[1].toLowerCase();
        const excluded =
          (shared !== undefined && shared !== "optional") ||
          negative.test(ctx) ||
          /^\s+(?:is |are )?(?:not (?:needed|required|wanted)|excluded|unnecessary)/i.test(
            tail,
          ) ||
          /\b(?:do not|don['’]t|never|not to)\s+(?:add|include|want|need|use|offer)\b/i.test(
            lead,
          );
        const maybe =
          vague ||
          shared === "optional" ||
          uncertain.test(lead) ||
          uncertain.test(phrase) ||
          /^(?: (?:is|are))? (?:optional|later|maybe|if possible|not sure|if needed)/i.test(
            tail,
          ) ||
          (!excluded && /\bor\b/i.test(raw.split(/\bwithout\b/i)[0])) ||
          sentence.endsWith("?") ||
          (excluded && group !== "Work") ||
          /\b(?:existing|currently|already|used to)\b/i.test(raw);
        const status = maybe ? "Unclear" : "Confirmed";
        if (excluded && group === "Work") group = "Exclusion";
        const q =
          excluded || maybe || id === "pay"
            ? quote(base, raw)
            : quote(base + position, phrase);
        const prev = rows.find((r) => r.id === id);
        if (prev) {
          if (!prev.quotes.some((x) => x.start === q.start))
            prev.quotes.push(q);
          if (
            prev.group !== group ||
            prev.status !== status ||
            (/^(date|site|count|style|method)$/.test(id) && prev.name !== name)
          ) {
            Object.assign(prev, {
              status: "Unclear",
              group: "Detail",
              rank: 0,
              name: id === "pay" ? "Payment conflict" : prev.name,
              reason:
                "These statements may conflict. Check both before committing.",
              question:
                id === "pay" && prev.quotes.some((q) => /deposit/i.test(q.text))
                  ? "Is the deposit an exception to the payment rule, payable in person, or should we remove it?"
                  : id === "pay"
                    ? "Should visitors pay on the site or should online payments be excluded?"
                    : "Which instruction should we follow for " +
                      prev.name.toLowerCase() +
                      "?",
            });
          }
          return;
        }
        rows.push({
          id,
          name,
          group,
          question,
          rank,
          status,
          quotes: [q],
          reason: maybe
            ? "The wording leaves the scope or meaning open."
            : excluded
              ? "The client rules this out."
              : "Explicitly stated in the request.",
        });
      }
      let m = raw.match(site);
      if (m && web) {
        const item = m[0].replace(
          /^(?:a|the|my|our|for|your|new|a new|this|need|build|no|without|skip|simple|modern|page|to|on|redesign|an|create|want|of) /i,
          "",
        );
        const qty = raw.match(count)?.[0];
        const title =
          qty && raw.indexOf(qty) < raw.indexOf(item)
            ? raw.slice(raw.indexOf(qty), raw.indexOf(item) + item.length)
            : item;
        add(
          "site",
          capital(title),
          title,
          /\b(?:to|on|for|into) (?:my|the|our|an existing) (?:[\w-]+ )?(?:website|site)\b/i.test(
            raw,
          ) && !qty
            ? "Detail"
            : "Work",
          "What kind of website should we build?",
          1,
        );
      } else if (
        !web &&
        !/supply|provide|send|share/i.test(raw) &&
        (m = raw.match(
          /\b(?:logo(?: design)?|brochure|mobile app|poster|flyer|illustration|pitch deck|brand identity|video|presentation|banner)\b/i,
        ))
      ) {
        add(
          "project",
          capital(m[0]),
          m[0],
          "Work",
          "What deliverable do you need?",
          1,
        );
      }
      if (
        (m = raw.match(count)) &&
        !rows
          .find((r) => r.id === "site")
          ?.name.toLowerCase()
          .includes(m[0].toLowerCase())
      )
        add(
          "count",
          capital(m[0]),
          m[0],
          "Detail",
          "How many pages are needed?",
          2,
        );
      for (const [id, re, title] of features) {
        if (
          !web &&
          ["integration", "menu", "map"].includes(id) &&
          !/\b(?:include|add|with)\b/i.test(raw)
        )
          continue;
        for (const hit of raw.matchAll(new RegExp(re, "ig"))) {
          const name =
            id === "booking"
              ? /table|class|reservation/i.test(hit[0])
                ? capital(hit[0])
                : "Appointment booking"
              : id === "pay"
                ? /deposit/i.test(hit[0])
                  ? "Deposit"
                  : capital(hit[0])
                : id === "chat"
                  ? hit[0].replace(/whats\s?app/i, "WhatsApp")
                  : capital(hit[0]);
          add(
            id === "integration" ? name : id,
            name,
            hit[0],
            "Work",
            id === "booking"
              ? "Should the site include booking?"
              : "Should we include " + name + ", and how should it work?",
            2,
            false,
            hit.index,
          );
        }
      }
      if (
        (m = raw.match(
          /\b(?:staff (?:will )?(?:confirm|approve)[^,]*|(?:instant|live|real.time) (?:booking|reservations?)|(?:book|reserve|confirm)\b.{0,25}instantly|manually confirm[^,]*)/i,
        ))
      )
        add(
          "method",
          "Booking method — " + m[0],
          m[0],
          "Detail",
          "Who confirms the appointment?",
          1,
        );
      if (
        (m = raw.match(
          /\b(?:modern|sleek|simple|beautiful|stylish|elegant|clean|professional|premium|cool|attractive|minimal(?:ist)?|fresh|luxur(?:y|ious)|user.friendly|nice|fancy|eye.catching|bold)\b/i,
        ))
      )
        add(
          "style",
          "Visual style",
          m[0],
          "Detail",
          "Which design feels “" +
            m[0] +
            "” to you, and what do you like about it?",
          6,
          true,
        );
      if ((m = raw.match(date)))
        add(
          "date",
          (web ? "Launch" : "Due") + " — " + m[0],
          m[0],
          "Detail",
          "What is the exact deadline?",
          3,
          !/\b(?:deadline|by|before|on|launch|live|ready|due|deliver|finish|complete|publish)\b/i.test(
            raw,
          ),
        );
      else if (
        (m = raw.match(
          /\b(?:asap|soon|quickly|urgent(?:ly)?|fast|as soon as possible|next (?:week|month|friday)|tomorrow|(?:within|in) [\w-]+ (?:days?|weeks?|months?)|end of (?:the )?(?:month|week))\b/i,
        ))
      )
        add(
          "date",
          web ? "Exact launch date" : "Exact deadline",
          m[0],
          "Detail",
          web
            ? "What date should the site go live?"
            : "What is the delivery date?",
          3,
          true,
        );
      if (
        (m = raw.match(
          /(?:[$₹£€]|\b(?:rs|inr|usd))\s?\d+(?:,\d{2,3})*(?:\.\d+)?k?\b/i,
        ))
      )
        add(
          "budget",
          "Budget — " + m[0],
          m[0],
          "Detail",
          "What budget should we work within?",
          3,
          !/budget|cost|spend/i.test(raw),
        );
      if (
        /\b(?:we|i|client|our team|you|designer|developer)\b/i.test(raw) &&
        /\b(?:supply|send|provid[eing]+|writ[eing]+|share|prepare|sends|supplies|give|have|create)\b/i.test(
          raw,
        ) &&
        /\b(?:copy|text|content|photos?|images?|pictures?|assets|materials?|logo)\b/i.test(
          raw,
        )
      ) {
        const yours =
          /\b(?:you|developer|designer)\b.{0,24}\b(?:supply|send|provide|write|share|prepare|create)\b/i.test(
            raw,
          );
        add(
          "owner" + base,
          raw.replace(/^(?:we|i)(?:['’]ll| will) /i, "Client will "),
          raw,
          yours ? "Work" : "Client duty",
          "Who will supply the required materials?",
          4,
          negative.test(raw),
        );
      }
      if (
        (m = raw.match(
          /\b(?:wordpress|shopify|webflow|wix|squarespace|next\.?js|react)\b/i,
        ))
      )
        add(
          "platform",
          "Platform — " + m[0],
          m[0],
          "Detail",
          "Which platform should we use?",
          2,
        );
      if (
        /\b(?:sign off|sign-off|approv(?:al|es?|ed))\b/i.test(raw) &&
        !/booking|request|slot/i.test(raw)
      )
        add(
          "approval",
          raw,
          raw,
          "Detail",
          "What should we show you for approval?",
          5,
          !/\b(?:will|when|after|once|by|must)\b/i.test(raw),
        );
    }
  }
  const booking = rows.find((r) => r.id === "booking");
  if (
    booking?.status === "Confirmed" &&
    booking.group === "Work" &&
    !rows.some((r) => r.id === "method")
  )
    rows.push({
      id: "method",
      name: "How booking works",
      status: "Unclear",
      group: "Detail",
      quotes: booking.quotes,
      question:
        "Should visitors request a time, reserve a slot instantly or do something else?",
      rank: 1,
      reason: "Booking is requested, but who confirms a slot is still open.",
    });
  if (web) {
    missing("site", "Website scope", "What should the website do?", 1);
    const pages =
      source.match(
        /\b(?:home|about(?: us)?|contact(?: us)?|services|pricing|gallery|portfolio|faq|products|blog)\b/gi,
      ) || [];
    const named =
      /pages?\b|sections?\b|\bhome\b/i.test(source) &&
      new Set(pages.map((s) => s.toLowerCase())).size >= 2;
    const explicit = source.match(
      /\b(?:pages?\s*(?:are|include|:|–|—)\s*|pages?\s*\()((?:home|about(?: us)?|contact(?: us)?|services|pricing|gallery|portfolio|faq|products|blog)(?:\s*(?:,\s*(?:and\s+)?|and\s+|&\s*)(?:home|about(?: us)?|contact(?: us)?|services|pricing|gallery|portfolio|faq|products|blog))+)\b/i,
    );
    if (
      explicit &&
      !negative.test(
        source
          .slice(Math.max(0, explicit.index! - 30), explicit.index)
          .split(/[.!?]/)
          .pop() || "",
      )
    ) {
      rows.push({
        id: "pages",
        name: "Pages — " + explicit[1],
        status: "Confirmed",
        group: "Detail",
        quotes: [quote(explicit.index!, explicit[0])],
        reason: "The request names these pages.",
        question: "Which pages should we include?",
        rank: 2,
      });
    } else if (named) {
      const matches = Array.from(
        source.matchAll(
          /\b(?:home|about(?: us)?|contact(?: us)?|services|pricing|gallery|portfolio|faq|products|blog)\b/gi,
        ),
      );
      rows.push({
        id: "pages",
        name: "Page names",
        status: "Unclear",
        group: "Detail",
        quotes: matches.map((m) => quote(m.index!, m[0])),
        reason: "Check whether these are separate pages or sections.",
        question:
          "Which of these should be separate pages: " + pages.join(", ") + "?",
        rank: 2,
      });
    } else
      missing(
        "pages",
        "Page names",
        count.test(source)
          ? "Which pages do you need?"
          : "How many pages do you need, and what should they be called?",
        2,
      );
    if (
      !rows.some(
        (f) => f.id.startsWith("owner") && /copy|text|content/i.test(f.name),
      )
    )
      missing("text", "Text ownership", "Who will write the text?", 4);
    if (
      !rows.some(
        (f) =>
          f.id.startsWith("owner") &&
          /photo|image|picture|asset|material|content/i.test(f.name),
      )
    )
      missing("images", "Image ownership", "Who will supply the images?", 4);
  } else {
    missing("project", "Deliverable", "What would you like us to create?", 1);
    missing(
      "format",
      "Delivery format",
      "Which files or formats do you need?",
      2,
    );
    if (!rows.some((f) => f.id.startsWith("owner")))
      missing(
        "owner",
        "Materials and owners",
        "Who will supply the source materials?",
        4,
      );
  }
  missing(
    "date",
    web ? "Launch date" : "Deadline",
    web
      ? "What date should the site go live?"
      : "When do you need the final deliverable?",
    3,
  );
  missing(
    "approval",
    "Approval criteria",
    "What should we show you for approval, and who will sign off?",
    5,
  );
  return rows;
}

export function outputs(rows: Finding[], source: string) {
  const ok = rows.filter(
    (f) => f.status === "Confirmed" && supported(f, source),
  );
  const open = rows
    .filter((f) => !ok.includes(f))
    .sort((a, b) => a.rank - b.rank);
  const list = (g: Group) => ok.filter((f) => f.group === g).map((f) => f.name);
  const section = (heading: string, items: string[]) =>
    items.length ? heading + "\n" + items.map((s) => "• " + s).join("\n") : "";
  const work = list("Work");
  const brief = [
    section("Project scope", work),
    section("Details", list("Detail")),
    section("Client responsibilities", list("Client duty")),
    section("Out of scope", list("Exclusion")),
    section(
      "To be confirmed",
      open.map((f) => f.name),
    ),
  ]
    .filter(Boolean)
    .join("\n\n");
  const checklist = work.map((s) => "☐ " + s).join("\n");
  const questions: string[] = [];
  for (const f of open) {
    if (["text", "images"].includes(f.id) && open.some((r) => r.id === "pages"))
      continue;
    let q = f.question;
    if (f.id === "pages") {
      const more = open.filter((r) => ["text", "images"].includes(r.id));
      if (more.length)
        q +=
          " " +
          (more.length === 2
            ? "Who will provide text and images?"
            : more[0].question);
    }
    if (!questions.includes(q)) questions.push(q);
  }
  return {
    Brief: brief,
    Checklist: checklist,
    Questions: questions
      .slice(0, 5)
      .map((q, i) => i + 1 + ". " + q)
      .join("\n\n"),
  };
}
