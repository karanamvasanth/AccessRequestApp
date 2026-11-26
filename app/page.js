'use client';

import { useEffect, useState } from 'react';
import { systems } from '../lib/systems.mjs';

const dateTime = new Intl.DateTimeFormat(undefined, {
  year: 'numeric', month: 'short', day: 'numeric',
  hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
});

async function api(path, body, signal) {
  const options = body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { cache: 'no-store', signal };
  const res = await fetch('/api/requests' + path, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

export default function Page() {
  const [role, setRole] = useState('Employee');
  const [requests, setRequests] = useState(null);
  const [filter, setFilter] = useState('All');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rejectionErrorId, setRejectionErrorId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api('', undefined, controller.signal).then(setRequests).catch((err) => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, []);

  async function submit(event, requestId) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form).entries());
    const decision = event.nativeEvent.submitter?.value || 'approve';
    setRejectionErrorId(null);

    if (requestId && decision === 'reject' && !fields.reason?.trim()) {
      setError('');
      setNotice('');
      setRejectionErrorId(requestId);
      form.elements.namedItem('reason')?.focus();
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await api(requestId ? `/${requestId}/${decision}` : '', fields);
      setRequests((current) => [saved, ...(current || []).filter((row) => row.id !== saved.id)]
        .sort((a, b) => b.id - a.id));
      form.reset();
      setNotice(requestId ? `Request #${saved.id} ${saved.status.toLowerCase()}.` : `Request #${saved.id} submitted.`);
    } catch (err) {
      setError(err.message);
      if (requestId) {
        try { setRequests(await api('')); } catch { /* Keep the decision error visible. */ }
      }
    } finally {
      setBusy(false);
    }
  }

  const visible = requests?.filter((row) => filter === 'All' || row.status === filter);

  return (
    <>
      <header>
        <div className="masthead">
          <span className="brand">Access Requests</span>
          <label className="role">View as
            <select value={role} onChange={(event) => setRole(event.target.value)} disabled={busy}>
              <option>Employee</option><option>Manager</option>
            </select>
          </label>
        </div>
      </header>
      <main>
        <h1>Access requests</h1>
        <p className="intro">Request access to company systems and track each decision.</p>
        {error && <p className="feedback error" role="alert">{error}</p>}
        {notice && <p className="feedback" role="status">{notice}</p>}
        <div className={role === 'Employee' ? 'workspace employee' : 'workspace'}>
          {role === 'Employee' && (
            <section className="panel create" aria-labelledby="new-request">
              <h2 id="new-request">New request</h2>
              <form onSubmit={submitEvent => submit(submitEvent)}>
                <label>Your name<input name="employee" placeholder="Full name" required maxLength={100} /></label>
                <label>System
                  <select name="system" required defaultValue="">
                    <option value="" disabled>Select a system</option>
                    {systems.map(system => <option key={system}>{system}</option>)}
                  </select>
                </label>
                <label>Reason<textarea name="reason" placeholder="Why do you need access?" rows={4} required maxLength={1000} /></label>
                <button className="primary" disabled={busy || !requests}>Submit request</button>
              </form>
            </section>
          )}
          <section aria-labelledby="request-list">
            <div className="list-head">
              <h2 id="request-list">Request list</h2>
              <label className="role">Status
                <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                  {['All', 'Pending', 'Approved', 'Rejected'].map(status => <option key={status}>{status}</option>)}
                </select>
              </label>
            </div>
            {!visible && !error && <p role="status">Loading requests…</p>}
            {visible?.length === 0 && <p className="panel empty">{filter === 'All' ? 'No requests yet.' : `No ${filter.toLowerCase()} requests.`}</p>}
            {visible?.map(row => (
              <article className="panel request" key={row.id}>
                <div className="request-head">
                  <div><h3>{row.system}</h3><p>#{row.id} · {row.employee}</p></div>
                  <span className={`badge ${row.status.toLowerCase()}`}>{row.status}</span>
                </div>
                <p className="reason">{row.reason}</p>
                <details>
                  <summary>History ({row.history.length})</summary>
                  <ol>
                    {row.history.map(event => (
                      <li key={event.action}>
                        <strong>{event.action}</strong> by {event.actor}
                        <time dateTime={event.at}>{dateTime.format(new Date(event.at))}</time>
                        {event.reason && <div className="reason">Reason: {event.reason}</div>}
                      </li>
                    ))}
                  </ol>
                </details>
                {role === 'Manager' && row.status === 'Pending' && (
                  <form className="decision" onSubmit={event => submit(event, row.id)} aria-label={`Decide request ${row.id}`}>
                    <label>Manager name<input name="manager" required maxLength={100} /></label>
                    <label>Rejection reason (required to reject)<textarea name="reason" rows={2} maxLength={1000} /></label>
                    <div className="actions">
                      <button value="approve" className="primary" disabled={busy}>Approve</button>
                      <button value="reject" className="reject" disabled={busy}>Reject</button>
                    </div>
                  </form>
                )}
              </article>
            ))}
          </section>
        </div>
      </main>
    </>
  );
}
