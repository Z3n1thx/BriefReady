# BriefReady
**Clarify before you commit.** Team HIJACK · We Code Coders · Round 2

BriefReady turns one client message into a source-linked review, an editable scope brief, a checklist and up to five initial client questions. It is designed for freelancers and small studios preparing estimates.

[Open the live website on Vercel](https://brief-ready-hazel-one.vercel.app) · [Source repository](https://github.com/Z3n1thx/BriefReady)

## Try the central workflow

1. Choose **Try an example** and **Salon website**, or paste one English client message. Remove sensitive details before pasting.
2. Select **Review request** or press Ctrl/Command + Enter. Filter by Confirmed, Unclear or Missing. Select “booking” to see the exact original wording.
3. Correct a finding with **Edit**. To capture something missed, select the original words and choose **Tag a phrase**, or enter an exact phrase and choose its occurrence. Use reviewer notes for ideas without a source.
4. Choose **View outputs**. The salon case has three confirmed work items. The client supplies photos and online payments are excluded. Edit the brief and questions directly. Use the pencil beside a checklist item to edit its underlying finding. Copy or download each output separately.
5. Return to the review and compare booking options. Record “Staff confirm each request by phone.” Preview the result, accept it, check that the booking question disappears and try **Undo**.
6. Try **Conflicting payments** to see a deposit conflict. Neither payment clause is a task. Select a quote to highlight both clauses.

## Run locally

Use Node.js 24 and npm. No API key, account, database, external model or environment file is required.

~~~sh
npm ci
npm run dev
~~~

Open the local address Vite prints. For a deployable static site run the following commands.

~~~sh
npm run build
npm run preview
~~~

The production website is hosted on [Vercel](https://brief-ready-hazel-one.vercel.app). The Vite build runs with `npm run build` and publishes `dist`. For a separate deployment, import this repository into Vercel using the Vite preset.

## Validation

Run npm test for Vitest. After npm run build, run npm run e2e with Google Chrome installed. Playwright starts the preview on 127.0.0.1 port 4260.

- 37 unit tests include a core set of 24 fictional requests across six categories. Additional checks cover source offsets, payment conflicts, exclusions, optional features, existing sites, page names, formatted budgets and dates.
- Six Chrome tests cover all four examples, keyboard submission, editing, copying, text downloads, private notes, mobile layout, reply and undo, blocked clipboard, phrase tagging, safe text display, conflict highlights and request monitoring. Copy success uses an isolated clipboard stub.
- These are development fixtures. The proposed blind evaluation, coverage target and timed five-person study remain unmeasured.

## Implementation and boundaries

React and TypeScript share one decision model. The local rules in src/engine.ts retain positions, separate work from duties and exclusions, and generate prioritized questions. src/main.tsx manages tab state and accessible native dialogs. Tailwind, custom CSS and locally bundled fonts style the interface.

The English rules prioritize common website features. Complex clauses, paraphrases, dates, unknown technologies and ambiguous owners can be missed or misclassified. Other projects receive general prompts. A matching quote proves the text is present. The reviewer checks the interpretation and any manual edits or replies. This is not an automatic quoting or sending service.

The app never submits the message to a backend or stores drafts in URLs or browser storage. Refresh, clear and closing the tab discard the working session. Clipboard and downloaded copies are outside the app. Changing the source requires confirmation before replacing the review. Finding changes regenerate drafts and one level of undo is available. Keep copies of edited deliverables before making further changes.

## Round 2 release notes

- Implemented the complete request, evidence, review and export flow from the Round 1 proposal.
- Included booking comparison, payment contradiction checks, reply preview and one-step undo early. Further testing is planned for Round 3.
- Added mobile layout, dark mode, example requests, text exports and clipboard fallback.
- Preserved punctuation in amounts and deadlines, and improved how the rules interpret optional features, negative lists and additions to existing websites.

## Team and assistance

The proposal assigns Piyush Kumar the implementation and deployment lead, Shreya Mall product design and usability research, and Nakul Singh requirements analysis and testing. These are planned roles. Codex assisted with implementation, tests, documentation and release preparation. ChatGPT supported the earlier proposal. The runtime uses local rules. The hero artwork is an original SVG. Icons come from Lucide, with DM Sans and Bricolage Grotesque from Fontsource.
