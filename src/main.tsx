import { useState, useRef, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  ShieldCheck,
  Moon,
  Sun,
  ChevronDown,
  Clipboard,
  MessageSquareText,
  FileText,
  ListChecks,
  MessagesSquare,
  LockKeyhole,
  X,
  Copy,
  Undo2,
  Trash2,
  Pencil,
  Check,
  Plus,
  Split,
  Reply,
  FileSearch,
  CircleHelp,
  CircleCheck,
  CircleDashed,
  StickyNote,
  Download,
  ScanText,
  Sparkles,
} from "lucide-react";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "./style.css";
import {
  analyze,
  outputs,
  examples,
  groups,
  labels,
  supported,
  quote,
  type Finding,
  type Group,
  type Quote,
} from "./engine";

type View = "Request" | "Review" | "Outputs";
type Tab = "Brief" | "Checklist" | "Questions";
type Drafts = Partial<Record<Tab, string>>;
type Snapshot = { rows: Finding[]; drafts: Drafts };
const empty: Snapshot = { rows: [], drafts: {} };
const info = [
  [FileText, "Editable brief", "Organize the project scope."],
  [ListChecks, "Scope checklist", "See what’s agreed."],
  [MessagesSquare, "Client questions", "Resolve what’s unclear."],
] as const;
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-labelledby="dialogtitle"
    >
      <div className="pad">
        <div className="line mb-5">
          <h2 id="dialogtitle">{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function App() {
  const [dark, theme] = useState(false);
  const [view, go] = useState<View>("Request");
  const [modal, show] = useState("");
  const [source, setSource] = useState("");
  const [original, setOriginal] = useState("");
  const [snapshot, set] = useState<Snapshot>(empty);
  const { rows, drafts } = snapshot;
  const [previous, save] = useState<Snapshot>();
  const [notes, note] = useState("");
  const [tab, select] = useState<Tab>("Brief");
  const [filter, filterBy] = useState("All");
  const [active, highlight] = useState<Quote[]>([]);
  const [edit, editing] = useState<Finding>();
  const [reply, answer] = useState("");
  const [menu, toggle] = useState(false);
  const [error, warn] = useState("");
  const [manual, manualCopy] = useState("");
  const [toast, notify] = useState("");
  const request = useRef<HTMLTextAreaElement>(null);
  const wording = useRef<HTMLParagraphElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const dropdown = useRef<HTMLDivElement>(null);
  const changed = source !== original;
  const built = outputs(rows, original);
  const output = drafts[tab] ?? built[tab];
  const close = () => {
    show("");
    answer("");
  };
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => notify(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    function dismiss(e: Event) {
      if (!dropdown.current?.contains(e.target as Node)) toggle(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    if (view !== "Request") head.current?.focus();
  }, [view]);
  function update(s: string) {
    setSource(s);
    warn("");
    toggle(false);
    request.current?.focus();
  }
  function reset() {
    set(empty);
    manualCopy("");
    save(undefined);
    highlight([]);
    note("");
    filterBy("All");
    select("Brief");
    editing(undefined);
    warn("");
    close();
  }
  function review(force = false) {
    if (!source.trim()) {
      warn("Enter a client message or choose an example to review.");
      request.current?.focus();
      return;
    }
    if (changed && original && !force) {
      show("Replace review?");
      return;
    }
    if (changed) {
      reset();
      setOriginal(source);
      set({ rows: analyze(source), drafts: {} });
    }
    go("Review");
  }
  function change(next: Finding[], msg: string) {
    save(snapshot);
    set({
      rows: next,
      drafts:
        outputs(next, original).Checklist === built.Checklist
          ? { Checklist: drafts.Checklist }
          : {},
    });
    filterBy("All");
    close();
    notify(msg);
    highlight([]);
  }
  function apply(f: Finding) {
    if (!supported(f, original)) return;
    change(
      rows.some((x) => x.id === f.id)
        ? rows.map((x) => (x.id === f.id ? f : x))
        : [...rows, f],
      f.reply ? "Reply accepted" : "Finding saved",
    );
  }
  function focusQuote(quotes: Quote[]) {
    highlight(quotes);
    requestAnimationFrame(() =>
      wording.current
        ?.querySelector("mark")
        ?.scrollIntoView({ block: "center", behavior: "smooth" }),
    );
  }
  function tag() {
    const sel = window.getSelection();
    let quotes: Quote[] = [];
    if (
      sel?.rangeCount &&
      wording.current?.contains(sel.anchorNode) &&
      wording.current.contains(sel.focusNode) &&
      sel.toString().trim()
    ) {
      const range = sel.getRangeAt(0).cloneRange();
      range.selectNodeContents(wording.current);
      range.setEnd(
        sel.getRangeAt(0).startContainer,
        sel.getRangeAt(0).startOffset,
      );
      quotes = [quote(range.toString().length, sel.toString())];
    }
    editing({
      id: "manual-" + Date.now(),
      name: quotes[0]?.text ?? "",
      status: "Confirmed",
      group: "Work",
      quotes,
      reason: "Tagged by reviewer.",
      question: "",
      rank: 2,
    });
    show("Tag a phrase");
  }
  function displayText() {
    const parts: ReactNode[] = [];
    let i = 0;
    for (const q of [...active].sort((a, b) => a.start - b.start)) {
      if (q.start < i) continue;
      parts.push(
        original.slice(i, q.start),
        <mark key={q.start}>{q.text}</mark>,
      );
      i = q.start + q.text.length;
    }
    return [...parts, original.slice(i)];
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(output);
      notify(tab + " copied");
    } catch {
      manualCopy(output);
      show("Copy manually");
    }
  }
  function download() {
    const a = document.createElement("a");
    const url = URL.createObjectURL(
      new Blob([output], { type: "text/plain;charset=utf-8" }),
    );
    a.href = url;
    a.download = "BriefReady-" + tab + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function editDraft(value: string) {
    set({ ...snapshot, drafts: { ...drafts, [tab]: value } });
  }
  const hasEdits = Object.values(drafts).some((x) => x !== undefined);
  const alert = hasEdits && (
    <p className="notice">
      Changing findings will regenerate your edited outputs. Undo restores the
      previous version.
    </p>
  );
  const clear = (
    <button className="soft" onClick={() => show("Clear this request?")}>
      <Trash2 />
      Clear
    </button>
  );
  const undo = previous && (
    <button
      className="soft"
      onClick={() => {
        set(previous);
        save(undefined);
        filterBy("All");
        highlight([]);
        notify("Last change undone");
      }}
    >
      <Undo2 />
      Undo
    </button>
  );
  const open = (f: Finding) => {
    editing(f);
    show("Record client reply");
  };
  return (
    <div className={dark ? "app dark" : "app"}>
      <header>
        <div className="line shell">
          <button className="brand" onClick={() => go("Request")}>
            <img src="./mark.svg" alt="" />
            BriefReady
          </button>
          <nav>
            <button
              aria-label="How it works"
              onClick={() => show("How it works")}
            >
              <BookOpen />
              <span>How it works</span>
            </button>
            <button aria-label="Privacy" onClick={() => show("Privacy")}>
              <ShieldCheck />
              <span>Privacy</span>
            </button>
            <i />
            <button
              aria-label={dark ? "Light mode" : "Dark mode"}
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </nav>
        </div>
      </header>
      {view === "Request" ? (
        <main className="start">
          <section className="hero">
            <div>
              <h1>
                Clarify before
                <br />
                you{" "}
                <em>
                  commit.
                  <svg
                    viewBox="0 0 250 18"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 14Q96 -3 245 9Q175 3 37 17"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                </em>
              </h1>
              <p>
                Turn a client message into an editable brief, a scope checklist,
                and questions to ask before you quote.
              </p>
            </div>
            <img src="./story.svg" alt="" />
          </section>
          <section className="card compose">
            <div className="line mb-4">
              <h2>
                <MessageSquareText />
                <label htmlFor="request">Client request</label>
              </h2>
              <div
                className="relative"
                ref={dropdown}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    toggle(false);
                    dropdown.current?.querySelector("button")?.focus();
                  }
                }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
                }}
              >
                <button
                  className="example"
                  aria-expanded={menu}
                  onClick={() => toggle(!menu)}
                >
                  <Sparkles />
                  Try an example
                  <ChevronDown size={16} />
                </button>
                {menu && (
                  <div className="menu">
                    {Object.entries(examples).map(([k, v]) => (
                      <button key={k} onClick={() => update(v)}>
                        {k}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="inputbox">
              <textarea
                ref={request}
                id="request"
                maxLength={5000}
                value={source}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") review();
                }}
                onChange={(e) => update(e.target.value)}
                placeholder="Paste a client message, email, or project request here…"
              />
              <div className="line">
                <div className="flex gap-3">
                  {!source ? (
                    <button
                      className="paste"
                      onClick={async () => {
                        try {
                          const t = await navigator.clipboard.readText();
                          if (!t || t.length > 5000) throw Error();
                          update(t);
                        } catch {
                          warn(
                            "Paste directly into the box using Ctrl+V, ⌘V or a long press. Limit 5,000 characters.",
                          );
                          request.current?.focus();
                        }
                      }}
                    >
                      <Clipboard />
                      Paste
                    </button>
                  ) : (
                    clear
                  )}
                </div>
                <span>{source.length.toLocaleString()} / 5,000</span>
              </div>
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="line action">
              <p>
                <LockKeyhole />
                Remove sensitive details before pasting.
              </p>
              <button className="primary" onClick={() => review()}>
                <ScanText />
                {original && !changed ? "Resume review" : "Review request"}
              </button>
            </div>
            {original && changed && (
              <button
                className="link mt-4"
                onClick={() => {
                  update(original);
                  go("Review");
                }}
              >
                Return to previous review
              </button>
            )}
          </section>
          <section className="benefits">
            {info.map(([Icon, label, desc]) => (
              <div key={label}>
                <span>
                  <Icon />
                </span>
                <div>
                  <h3>{label}</h3>
                  <small>{desc}</small>
                </div>
              </div>
            ))}
          </section>
        </main>
      ) : (
        <main className="workspace shell">
          <div className="line wrap mb-5">
            <h1 tabIndex={-1} ref={head}>
              {view === "Review" ? "Review findings" : "Your outputs"}
            </h1>
            <div className="buttons">
              {undo}
              {clear}
              <button
                className="primary"
                onClick={() => go(view === "Review" ? "Outputs" : "Review")}
              >
                {view === "Review" ? (
                  <>
                    <FileText />
                    View outputs
                  </>
                ) : (
                  <>
                    <FileSearch />
                    Review findings
                  </>
                )}
              </button>
            </div>
          </div>
          <div className="columns">
            <aside>
              <section className="card pad">
                <div className="line">
                  <h2>Original request</h2>
                  <button className="soft" onClick={() => go("Request")}>
                    <Pencil />
                    Edit
                  </button>
                </div>
                <p className="source" ref={wording}>
                  {displayText()}
                </p>
                <button
                  className="outline"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={tag}
                >
                  <Plus />
                  Tag a phrase
                </button>
                <small className="block mt-3">
                  Select text or enter a phrase to add a missed finding.
                </small>
              </section>
              <details className="card pad">
                <summary>
                  <StickyNote />
                  Reviewer notes
                </summary>
                <textarea
                  aria-label="Reviewer notes"
                  value={notes}
                  onChange={(e) => note(e.target.value)}
                  placeholder="Ideas to revisit…"
                />
                <small>Private to this tab. Excluded from all outputs.</small>
              </details>
              <small className="block px-2">
                Refreshing or closing this tab discards your work.
              </small>
            </aside>
            {view === "Review" ? (
              <section className="card findings">
                <div className="filters">
                  {["All", ...labels].map((label) => (
                    <button
                      key={label}
                      className={filter === label ? "selected" : ""}
                      aria-pressed={filter === label}
                      onClick={() => filterBy(label)}
                    >
                      {label}{" "}
                      {
                        rows.filter(
                          (f) => label === "All" || f.status === label,
                        ).length
                      }
                    </button>
                  ))}
                </div>
                {!rows.some((f) => filter === "All" || f.status === filter) && (
                  <p className="pad">No findings with this label.</p>
                )}
                {rows
                  .filter((f) => filter === "All" || f.status === filter)
                  .map((f) => (
                    <article key={f.id}>
                      <div className="line">
                        <span className={"badge " + f.status}>
                          {f.status === "Confirmed" ? (
                            <CircleCheck />
                          ) : f.status === "Unclear" ? (
                            <CircleHelp />
                          ) : (
                            <CircleDashed />
                          )}
                          {f.status}
                        </span>
                        <button
                          className="soft"
                          aria-label={"Edit " + f.name}
                          onClick={() => {
                            editing(f);
                            show("Edit finding");
                          }}
                        >
                          <Pencil />
                          Edit
                        </button>
                      </div>
                      <h3>{f.name}</h3>
                      <small>
                        {f.status === "Confirmed" ? f.group + " · " : ""}
                        {f.reason}
                      </small>
                      {f.reply && (
                        <p className="notice">Client reply · “{f.reply}”</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {f.quotes.map((q) => (
                          <button
                            className="quoted"
                            key={q.start}
                            onClick={() =>
                              focusQuote(f.rank === 0 ? f.quotes : [q])
                            }
                          >
                            “{q.text}”
                          </button>
                        ))}
                      </div>
                      {f.status !== "Confirmed" && (
                        <>
                          <p className="my-2">{f.question}</p>
                          <div className="buttons">
                            {f.id === "method" && (
                              <button
                                className="outline"
                                onClick={() => show("Compare booking options")}
                              >
                                <Split />
                                Compare options
                              </button>
                            )}
                            <button className="soft" onClick={() => open(f)}>
                              <Reply />
                              Record reply
                            </button>
                          </div>
                        </>
                      )}
                    </article>
                  ))}
              </section>
            ) : (
              <section className="card pad outputs">
                <div className="filters">
                  {(["Brief", "Checklist", "Questions"] as const).map((k) => (
                    <button
                      key={k}
                      aria-pressed={tab === k}
                      className={tab === k ? "selected" : ""}
                      onClick={() => select(k)}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <h2>
                  {tab === "Brief"
                    ? "Project brief"
                    : tab === "Checklist"
                      ? "Scope checklist"
                      : "Questions for the client"}
                </h2>
                <small>
                  {tab === "Brief"
                    ? "Edit this draft before sharing. Review changes regenerate the outputs."
                    : tab === "Questions"
                      ? "Up to five priority questions. All open items remain in the brief."
                      : "Only confirmed work is included. Edit a finding to change its wording."}
                </small>
                {tab === "Checklist" ? (
                  <div className="tasks">
                    {rows
                      .filter(
                        (f) => f.status === "Confirmed" && f.group === "Work",
                      )
                      .map((f) => (
                        <div key={f.id} className="line">
                          <label>
                            <input
                              type="checkbox"
                              checked={output
                                .split("\n")
                                .includes("☑ " + f.name)}
                              onChange={(e) =>
                                editDraft(
                                  output
                                    .split("\n")
                                    .map((l) =>
                                      l.slice(2) === f.name
                                        ? (e.target.checked ? "☑ " : "☐ ") +
                                          f.name
                                        : l,
                                    )
                                    .join("\n"),
                                )
                              }
                            />
                            {f.name}
                          </label>
                          <button
                            aria-label={"Edit " + f.name}
                            onClick={() => {
                              editing(f);
                              show("Edit finding");
                            }}
                          >
                            <Pencil />
                          </button>
                        </div>
                      ))}
                    {!built.Checklist && (
                      <p>
                        No confirmed work yet. Tag a phrase in the original
                        request to add a task.
                      </p>
                    )}
                  </div>
                ) : (
                  <textarea
                    aria-label={tab}
                    value={output}
                    placeholder="No open questions. Add one here if needed."
                    onChange={(e) => editDraft(e.target.value)}
                  />
                )}
                <div className="buttons">
                  {drafts[tab] !== undefined && (
                    <button
                      className="soft"
                      onClick={() =>
                        set({
                          ...snapshot,
                          drafts: { ...drafts, [tab]: undefined },
                        })
                      }
                    >
                      <Undo2 />
                      Reset
                    </button>
                  )}
                  <button
                    className="outline"
                    disabled={!output.trim()}
                    onClick={download}
                  >
                    <Download />
                    Save text
                  </button>
                  <button
                    className="primary"
                    disabled={!output.trim()}
                    onClick={copy}
                  >
                    <Copy />
                    Copy {tab.toLowerCase()}
                  </button>
                </div>
              </section>
            )}
          </div>
        </main>
      )}
      <footer>
        <ShieldCheck />
        Runs locally in your browser <b>·</b> Refreshing clears your work
      </footer>
      {modal && (
        <Modal title={modal} close={close}>
          {modal === "How it works" && (
            <div className="prose">
              <h3>Paste a client message</h3>
              <p>
                Use one English request at a time. Website projects work best.
                Try the salon example to explore.
              </p>
              <h3>Review the evidence</h3>
              <p>
                Click a quote to find it in the original. Local rules can miss
                context. Correct labels or tag text before sharing.
              </p>
              <h3>Prepare your reply</h3>
              <p>
                Copy the brief, confirmed work checklist or up to five questions
                separately. Record a client answer to resolve one decision at a
                time.
              </p>
              <button className="primary" onClick={close}>
                Got it
              </button>
            </div>
          )}
          {modal === "Privacy" && (
            <div className="prose">
              <p>
                The app processes your messages, notes and replies in this tab.
                It sends none of that text to a server or AI model.
              </p>
              <p>
                Remove sensitive information first. Refreshing, closing or
                clearing the tab discards your draft. Copied text and saved
                files stay on your device.
              </p>
              <button className="primary" onClick={close}>
                Got it
              </button>
            </div>
          )}
          {modal === "Clear this request?" && (
            <>
              <p>
                This removes the request, replies, edits and notes. Copied text
                and downloaded files remain on your device.
              </p>
              <div className="buttons mt-5">
                <button className="outline" onClick={close}>
                  Cancel
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    reset();
                    update("");
                    setOriginal("");
                    go("Request");
                  }}
                >
                  Clear all
                </button>
              </div>
            </>
          )}
          {modal === "Replace review?" && (
            <>
              <p>
                Reanalyzing this message replaces your findings, notes, replies
                and edited outputs.
              </p>
              <div className="buttons mt-5">
                <button className="outline" onClick={close}>
                  Cancel
                </button>
                <button className="primary" onClick={() => review(true)}>
                  Replace review
                </button>
              </div>
            </>
          )}
          {modal === "Compare booking options" && (
            <div className="prose">
              <h3>Request a time</h3>
              <p>
                Send the preferred time to staff. Staff check availability and
                call back. Test that the visitor knows the request is pending.
              </p>
              <h3>Reserve instantly</h3>
              <p>
                Show live availability, hold the slot and confirm immediately.
                Test that two people can’t book the same stylist at the same
                time.
              </p>
              <p>
                The client can suggest another flow. These examples stay outside
                the checklist.
              </p>
              <button className="primary" onClick={close}>
                Keep open
              </button>
            </div>
          )}
          {modal === "Copy manually" && (
            <>
              <p>
                Clipboard access is unavailable. Select and copy this text with
                your keyboard or a long press.
              </p>
              <textarea
                aria-label="Copy manually"
                readOnly
                ref={(e) => {
                  if (e)
                    setTimeout(() => {
                      e.focus();
                      e.select();
                    }, 50);
                }}
                value={manual}
              />
            </>
          )}
          {modal === "Record client reply" && edit && (
            <>
              <p>{edit.question}</p>
              <textarea
                aria-label="Client reply"
                value={reply}
                onChange={(e) => answer(e.target.value)}
                placeholder="Paste the client’s answer…"
              />
              <button
                className="primary"
                disabled={!reply.trim()}
                onClick={() => show("Preview reply")}
              >
                Preview change
              </button>
            </>
          )}
          {modal === "Preview reply" && edit && (
            <div className="prose">
              <small>Before · {edit.status}</small>
              <h3>{edit.name}</h3>
              <small>Proposed · Confirmed</small>
              <p>{reply}</p>
              <label>
                Record as
                <select
                  value={edit.group}
                  onChange={(e) =>
                    editing({ ...edit, group: e.target.value as Group })
                  }
                >
                  {groups.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
              {alert}
              <div className="buttons mt-4">
                <button className="outline" onClick={close}>
                  Keep open
                </button>
                <button
                  className="primary"
                  onClick={() =>
                    apply({
                      ...edit,
                      name: edit.name + " — " + reply.trim(),
                      reply: reply.trim(),
                      status: "Confirmed",
                      reason: "Accepted client reply.",
                    })
                  }
                >
                  Accept change
                </button>
              </div>
            </div>
          )}
          {["Edit finding", "Tag a phrase"].includes(modal) && edit && (
            <Editor
              finding={edit}
              source={original}
              alert={alert}
              apply={apply}
              remove={
                modal === "Edit finding"
                  ? () =>
                      change(
                        rows.filter((f) => f.id !== edit.id),
                        "Finding removed",
                      )
                  : undefined
              }
            />
          )}
        </Modal>
      )}
      <div role="status">
        {toast && (
          <div className="toast">
            <Check />
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
function Editor({
  finding,
  source,
  alert,
  apply,
  remove,
}: {
  finding: Finding;
  source: string;
  alert: ReactNode;
  apply: (f: Finding) => void;
  remove?: () => void;
}) {
  const [item, set] = useState(finding);
  const [phrase, write] = useState(item.quotes[0]?.text || "");
  const occurrences: number[] = [];
  if (phrase.trim())
    for (
      let i = source.indexOf(phrase);
      i !== -1;
      i = source.indexOf(phrase, i + phrase.length)
    )
      occurrences.push(i);
  const next = {
    ...item,
    name: item.name.trim(),
    question:
      item.question.trim() || "Could you clarify " + item.name.trim() + "?",
    reason: "Reviewed manually.",
    quotes: item.status === "Missing" ? [] : item.quotes,
    reply: item.status === "Missing" ? undefined : item.reply,
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (supported(next, source) && next.name) apply(next);
      }}
    >
      {item.status !== "Missing" && !item.reply && (
        <>
          <label>
            Exact phrase from the original
            <textarea
              value={phrase}
              onChange={(e) => {
                const t = e.target.value;
                write(t);
                set({ ...item, quotes: [quote(source.indexOf(t), t)] });
              }}
            />
          </label>
          {occurrences.length > 1 && (
            <label>
              Occurrence
              <select
                value={item.quotes[0]?.start}
                onChange={(e) =>
                  set({ ...item, quotes: [quote(+e.target.value, phrase)] })
                }
              >
                {occurrences.map((p, i) => (
                  <option key={p} value={p}>
                    {i + 1} · character {p + 1}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!supported(next, source) && (
            <small>Enter a matching phrase to save this label.</small>
          )}
        </>
      )}
      <label>
        Finding
        <input
          required
          value={item.name}
          onChange={(e) => set({ ...item, name: e.target.value })}
        />
      </label>
      <label>
        Status
        <select
          value={item.status}
          onChange={(e) =>
            set({ ...item, status: e.target.value as Finding["status"] })
          }
        >
          {labels.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {item.status === "Confirmed" ? (
        <label>
          Group
          <select
            value={item.group}
            onChange={(e) => set({ ...item, group: e.target.value as Group })}
          >
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      ) : (
        <label>
          Question
          <input
            value={item.question}
            onChange={(e) => set({ ...item, question: e.target.value })}
          />
        </label>
      )}
      {alert}
      <div className="line mt-5">
        {remove && (
          <button type="button" className="soft" onClick={remove}>
            <Trash2 />
            Remove
          </button>
        )}
        <button
          className="primary"
          disabled={!next.name || !supported(next, source)}
        >
          Save finding
        </button>
      </div>
    </form>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
