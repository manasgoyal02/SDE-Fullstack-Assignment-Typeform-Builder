'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, Form } from '../lib/api';

export default function Home() {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [deleting, setDeleting] = useState<Form | null>(null);
  const [soon, setSoon] = useState('');

  const load = () =>
    api.forms()
      .then(setForms)
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const notice = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(''), 1800);
  };

  const create = async () => {
    const form = await api.create({
      title: 'Untitled form',
      questions: [],
      settings: { theme: '#191919' },
    });

    location.href = `/builder/${form.id}`;
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          type<span>flow</span>
        </Link>

        <nav>
          <button className="active">▦ My workspace</button>
          <button onClick={() => setSoon('Templates')}>◫ Templates</button>
          <button onClick={() => setSoon('Insights')}>◈ Insights</button>
        </nav>

        <div className="side-bottom">
          <div className="avatar">M</div>
          <div>
            <b>My workspace</b>
            <small>Free plan</small>
          </div>
        </div>
      </aside>

      <section className="dashboard">
        <header className="topbar">
          <div>
            <span className="eyebrow">MY WORKSPACE</span>
            <h1>Good evening, Manas</h1>
          </div>

          <button className="primary" onClick={create}>
            ＋ Create a new form
          </button>
        </header>

        {toast && <div className="toast">✓ {toast}</div>}

        <div className="dash-tabs">
          <b>
            My forms <span>{forms.length}</span>
          </b>
          <button onClick={() => setSoon('Shared with me')}>
            Shared with me
          </button>
          <button onClick={() => setSoon('Trash')}>Trash</button>
        </div>

        <div className="forms-head">
          <span>NAME</span>
          <span>RESPONSES</span>
          <span>STATUS</span>
          <span>LAST MODIFIED</span>
        </div>

        {loading ? (
          <p>Loading your forms…</p>
        ) : (
          <div className="form-list">
            {forms.map((form) => (
              <Link
                href={`/builder/${form.id}`}
                className="form-row"
                key={form.id}
              >
                <div className="form-title">
                  <div className="form-icon">▣</div>
                  <b>{form.title}</b>
                </div>

                <span>{form.response_count}</span>

                <span>
                  <i className={`status ${form.status}`} />
                  {form.status}
                </span>

                <span className="modified">
                  {new Date(form.updated_at).toLocaleDateString()}
                </span>

                <div className="row-actions">
                  <button
                    title="Duplicate"
                    onClick={async (event) => {
                      event.preventDefault();
                      event.stopPropagation();

                      await api.duplicate(form.id);
                      notice('Copy created');
                      load();
                    }}
                  >
                    ⧉
                  </button>

                  <button
                    title="Delete"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setDeleting(form);
                    }}
                  >
                    ⌫
                  </button>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="template-callout">
          <div>
            <span>✦</span>
            <h2>Start with a template</h2>
            <p>Use an expertly designed template to get started quickly.</p>
          </div>

          <button onClick={() => setSoon('Templates')}>
            Explore templates →
          </button>
        </div>
      </section>

      {(deleting || soon) && (
        <div
          className="modal-backdrop"
          onMouseDown={() => {
            setDeleting(null);
            setSoon('');
          }}
        >
          <section
            className="delete-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            {soon ? (
              <>
                <span className="modal-icon">✦</span>
                <h2>{soon} is coming soon</h2>
                <p>
                  We’re designing this workspace area next. Your forms and
                  responses are available in My workspace.
                </p>
                <div>
                  <button className="danger" onClick={() => setSoon('')}>
                    Got it
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="modal-icon">⌫</span>
                <h2>Delete this form?</h2>
                <p>
                  <b>{deleting?.title}</b> and all its responses will be
                  permanently removed.
                </p>
                <div>
                  <button onClick={() => setDeleting(null)}>Cancel</button>
                  <button
                    className="danger"
                    onClick={async () => {
                      if (deleting) {
                        await api.remove(deleting.id);
                      }

                      setDeleting(null);
                      notice('Form deleted');
                      load();
                    }}
                  >
                    Delete form
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
