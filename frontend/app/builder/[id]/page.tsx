"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  api,
  Form,
  Question,
  newQuestion,
  questionTypes,
} from "../../../lib/api";
export default function Builder({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [form, setForm] = useState<Form | null>(null),
    [active, setActive] = useState(0),
    [tab, setTab] = useState<"content" | "design" | "settings">("content"),
    [saveState, setSaveState] = useState("All changes saved"),
    [menu, setMenu] = useState(false),
    [share, setShare] = useState(false);
  useEffect(() => {
    params.then(({ id }) => api.form(id).then(setForm));
  }, [params]);
  if (!form) return <div className="center">Loading builder...</div>;
  const persist = async (next: Form) => {
    setForm(next);
    setSaveState("Saving...");
    try {
      setForm(await api.update(next.id, next));
      setSaveState("All changes saved");
    } catch {
      setSaveState("Could not save");
    }
  };
  const q = form.questions[active];
  const edit = (patch: Partial<Question>, commit = false) => {
    const next = {
      ...form,
      questions: form.questions.map((x, i) =>
        i === active ? { ...x, ...patch } : x,
      ),
    };
    commit ? void persist(next) : setForm(next);
  };
  const add = (type: string) => {
    const questions = [...form.questions, newQuestion(type)],
      next = { ...form, questions };
    setActive(questions.length - 1);
    setMenu(false);
    void persist(next);
  };
  const del = () => {
    if (!q) return;
    const questions = form.questions.filter((_, i) => i !== active);
    setActive(Math.max(0, active - 1));
    void persist({ ...form, questions });
  };
  const reorder = (from: number, to: number) => {
    const questions = [...form.questions],
      [item] = questions.splice(from, 1);
    questions.splice(to, 0, item);
    setActive(to);
    void persist({ ...form, questions });
  };
  const publish = async () => {
    const next = await api.publish(form.id, form.status !== "published");
    setForm(next);
    if (next.status === "published") setShare(true);
  };
  const copy = () => {
    navigator.clipboard.writeText(
      `${"https://frontend-sigma-nine-79.vercel.app"}/to/${form.slug}`,
    );
    setShare(false);
    setSaveState("Share link copied!");
  };
  return (
    <main className="builder">
      <header className="builder-top">
        <Link href="/" className="brand">
          type<span>flow</span>
        </Link>
        <input
          className="form-name"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          onBlur={() => void persist(form)}
        />
        <span className="save-state">{saveState}</span>
        <Link className="preview-link" href={`/responses/${form.id}`}>
          Results
        </Link>
        <button
          className="preview-link"
          onClick={() => window.open(`/to/${form.slug}`, "_blank")}
        >
          Preview &rarr;
        </button>
        <button
          className={form.status === "published" ? "published-btn" : "primary"}
          onClick={publish}
        >
          {form.status === "published" ? "Unpublish" : "Publish"}
        </button>
      </header>
      <div className="builder-body">
        <aside className="question-nav">
          <button className="add-q" onClick={() => setMenu(!menu)}>
            {" "}
            Add question
          </button>
          {menu && (
            <div className="type-menu">
              {questionTypes.map((t) => (
                <button key={t.type} onClick={() => add(t.type)}>
                  <b>{t.icon}</b>
                  {t.name}
                </button>
              ))}
            </div>
          )}
          {form.questions.map((x, i) => (
            <div
              key={x.id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("q", String(i))}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => reorder(Number(e.dataTransfer.getData("q")), i)}
              onClick={() => setActive(i)}
              className={"question-tile " + (i === active ? "selected" : "")}
            >
              <span className="grab"></span>
              <i>{i + 1}</i>
              <span>{x.title || "Untitled question"}</span>
              <small>
                {questionTypes.find((t) => t.type === x.type)?.name}
              </small>
            </div>
          ))}
        </aside>
        <section className="edit-area">
          {!q ? (
            <div className="empty-state">
              <h2>Let's make a form</h2>
              <button className="primary" onClick={() => setMenu(true)}>
                Add a question
              </button>
            </div>
          ) : (
            <>
              <div className="question-count">
                QUESTION {active + 1} OF {form.questions.length}
              </div>
              <textarea
                className="question-title"
                value={q.title}
                onChange={(e) => edit({ title: e.target.value })}
                onBlur={() => void persist(form)}
                rows={2}
              />
              <textarea
                className="question-desc"
                value={q.description}
                placeholder="Add a description (optional)"
                onChange={(e) => edit({ description: e.target.value })}
                onBlur={() => void persist(form)}
                rows={2}
              />
              <Preview q={q} />
              <button className="delete-question" onClick={del}>
                {" "}
                Delete question
              </button>
            </>
          )}
        </section>
        <aside className="config">
          <div className="config-tabs">
            <button
              className={tab === "content" ? "on" : ""}
              onClick={() => setTab("content")}
            >
              Content
            </button>
            <button
              className={tab === "design" ? "on" : ""}
              onClick={() => setTab("design")}
            >
              Design
            </button>
            <button
              className={tab === "settings" ? "on" : ""}
              onClick={() => setTab("settings")}
            >
              Settings
            </button>
          </div>
          {tab === "content" && q && <Content q={q} edit={edit} />}{" "}
          {tab === "design" && <Design form={form} save={persist} />}{" "}
          {tab === "settings" && <Settings form={form} save={persist} />}
        </aside>
      </div>
      {share && (
        <div className="modal-backdrop">
          <section className="delete-modal">
            <span className="modal-icon"></span>
            <h2>Your form is live</h2>
            <p>Anyone with this link can fill it out.</p>
            <input
              className="share-input"
              readOnly
              value={`${"https://frontend-sigma-nine-79.vercel.app"}/to/${form.slug}`}
            />
            <div>
              <button onClick={() => setShare(false)}>Close</button>
              <button className="danger" onClick={copy}>
                Copy link
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
function Preview({ q }: { q: Question }) {
  const [v, setV] = useState("");
  if (q.type === "multiple_choice" || q.type === "yes_no")
    return (
      <div className="choices">
        {(q.type === "yes_no" ? ["Yes", "No"] : q.options).map((x, i) => (
          <button
            key={x}
            className={v === x ? "chosen" : ""}
            onClick={() => setV(x)}
          >
            <b>{String.fromCharCode(65 + i)}</b>
            {x}
          </button>
        ))}
      </div>
    );
  if (q.type === "dropdown")
    return (
      <select
        className="select-answer"
        value={v}
        onChange={(e) => setV(e.target.value)}
      >
        <option value="">Choose an option</option>
        {q.options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    );
  return (
    <input
      className="answer-box live-input"
      value={v}
      onChange={(e) => setV(e.target.value)}
      placeholder="Type your answer here..."
    />
  );
}
function Content({
  q,
  edit,
}: {
  q: Question;
  edit: (x: Partial<Question>, c?: boolean) => void;
}) {
  return (
    <div className="config-content">
      <label>QUESTION TYPE</label>
      <select
        value={q.type}
        onChange={(e) =>
          edit(
            {
              type: e.target.value,
              options:
                e.target.value === "yes_no"
                  ? ["Yes", "No"]
                  : e.target.value === "rating"
                    ? ["1", "2", "3", "4", "5"]
                    : q.options,
            },
            true,
          )
        }
      >
        {questionTypes.map((t) => (
          <option key={t.type} value={t.type}>
            {t.name}
          </option>
        ))}
      </select>
      <label>HELP TEXT</label>
      <textarea
        value={q.description}
        onChange={(e) => edit({ description: e.target.value })}
        onBlur={() => edit({}, true)}
        placeholder="Add guidance for respondents"
        rows={3}
      />
      {["multiple_choice", "dropdown"].includes(q.type) && (
        <div className="options">
          {q.options.map((x, i) => (
            <div key={i}>
              <input
                value={x}
                onChange={(e) =>
                  edit({
                    options: q.options.map((o, n) =>
                      n === i ? e.target.value : o,
                    ),
                  })
                }
                onBlur={() => edit({}, true)}
              />
              <button
                onClick={() =>
                  edit({ options: q.options.filter((_, n) => n !== i) }, true)
                }
              ></button>
            </div>
          ))}
          <button
            onClick={() =>
              edit(
                { options: [...q.options, `Option ${q.options.length + 1}`] },
                true,
              )
            }
          >
            {" "}
            Add choice
          </button>
        </div>
      )}
      <div className="required">
        <span>
          <b>Required</b>
          <small>Respondents must answer</small>
        </span>
        <button
          className={"switch " + (q.required ? "yes" : "")}
          onClick={() => edit({ required: !q.required }, true)}
        >
          <i />
        </button>
      </div>
    </div>
  );
}
function Design({
  form,
  save,
}: {
  form: Form;
  save: (x: Form) => Promise<void>;
}) {
  return (
    <div className="config-content">
      <label>FORM THEME</label>
      <p className="muted">
        Apply a background color to the respondent experience.
      </p>
      <div className="swatches">
        {["#191919", "#2f6fed", "#7023bd", "#ea5b42", "#16736b", "#f7e0a3"].map(
          (c) => (
            <button
              key={c}
              style={{ background: c }}
              className={
                (form.settings.theme || "#191919") === c ? "picked" : ""
              }
              onClick={() =>
                void save({ ...form, settings: { ...form.settings, theme: c } })
              }
            />
          ),
        )}
      </div>
    </div>
  );
}
function Settings({
  form,
  save,
}: {
  form: Form;
  save: (x: Form) => Promise<void>;
}) {
  const logic = form.settings.logic || {
    sourceQuestionId: "",
    expectedValue: "",
    targetQuestionId: "",
  };
  const sources = form.questions.filter((q) =>
    ["multiple_choice", "dropdown", "yes_no"].includes(q.type),
  );
  const source = sources.find((q) => q.id === logic.sourceQuestionId);
  const sourceIndex = form.questions.findIndex(
    (q) => q.id === logic.sourceQuestionId,
  );
  const targetQuestions = form.questions.filter(
    (q, index) => index > sourceIndex + 1,
  );
  const update = (patch: Partial<typeof logic>) =>
    void save({
      ...form,
      settings: { ...form.settings, logic: { ...logic, ...patch } },
    });
  return (
    <div className="config-content">
      <label>THANK YOU SCREEN</label>
      <textarea
        value={form.settings.thankYou || ""}
        onChange={(e) =>
          void save({
            ...form,
            settings: { ...form.settings, thankYou: e.target.value },
          })
        }
        placeholder="Thank you for your response!"
        rows={5}
      />
      <div className="setting-card">
        <b>Logic jumps</b>
        <p>
          Basic branching: send respondents to another question when an answer
          matches.
        </p>
        <label>IF THIS QUESTION</label>
        <select
          value={logic.sourceQuestionId}
          onChange={(e) => {
            const next = sources.find((q) => q.id === e.target.value);
            update({
              sourceQuestionId: e.target.value,
              expectedValue: next?.options?.[0] || "",
              targetQuestionId: targetQuestions[0]?.id || "",
            });
          }}
        >
          <option value="">No rule</option>
          {sources.map((q) => (
            <option key={q.id} value={q.id}>
              {q.title}
            </option>
          ))}
        </select>
        {source && (
          <>
            <label>ANSWER IS</label>
            <select
              value={logic.expectedValue}
              onChange={(e) => update({ expectedValue: e.target.value })}
            >
              {(source.type === "yes_no" ? ["Yes", "No"] : source.options).map(
                (value) => (
                  <option key={value}>{value}</option>
                ),
              )}
            </select>
            <label>JUMP TO</label>
            <select
              value={logic.targetQuestionId}
              onChange={(e) => update({ targetQuestionId: e.target.value })}
            >
              {targetQuestions.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </select>
            <button
              onClick={() =>
                void save({
                  ...form,
                  settings: { ...form.settings, logic: undefined },
                })
              }
            >
              Clear logic rule
            </button>
          </>
        )}
      </div>
      <div className="setting-card">
        <b>Response notifications</b>
        <p>Coming soon</p>
      </div>
    </div>
  );
}
