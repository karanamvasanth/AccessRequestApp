import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { systems } from './systems.mjs';

export class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function required(value, label, limit) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed || trimmed.length > limit) {
    throw new RequestError(`${label} must contain 1 to ${limit} characters.`);
  }
  return trimmed;
}

function present(row) {
  const history = [{ action: 'Created', actor: row.employee, at: row.created_at }];
  if (row.status !== 'Pending') {
    history.push({
      action: row.status,
      actor: row.manager,
      at: row.decided_at,
      reason: row.rejection_reason,
    });
  }
  return { id: row.id, employee: row.employee, system: row.system, reason: row.reason, status: row.status, history };
}

export function openStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY,
      employee TEXT NOT NULL,
      system TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Approved', 'Rejected')),
      manager TEXT,
      decided_at TEXT,
      rejection_reason TEXT
    );
  `);
  const insert = db.prepare('INSERT INTO requests (employee, system, reason, created_at) VALUES (?, ?, ?, ?) RETURNING *');
  const list = db.prepare('SELECT * FROM requests ORDER BY id DESC');
  const find = db.prepare('SELECT id FROM requests WHERE id = ?');
  // The status and audit event fields change together, and only the first decision wins.
  const update = db.prepare(`
    UPDATE requests SET status = ?, manager = ?, decided_at = ?, rejection_reason = ?
    WHERE id = ? AND status = 'Pending' RETURNING *
  `);

  return {
    list() {
      return list.all().map(present);
    },
    create(input) {
      const employee = required(input?.employee, 'Employee name', 100);
      const reason = required(input?.reason, 'Request reason', 1000);
      if (!systems.includes(input?.system)) throw new RequestError('Select a supported system.');
      return present(insert.get(employee, input.system, reason, new Date().toISOString()));
    },
    decide(id, decision, input) {
      if (!Number.isSafeInteger(id) || id < 1) throw new RequestError('Request not found.', 404);
      if (decision !== 'approve' && decision !== 'reject') throw new RequestError('Decision not found.', 404);
      const manager = required(input?.manager, 'Manager name', 100);
      const rejected = decision === 'reject';
      const reason = rejected ? required(input?.reason, 'Rejection reason', 1000) : null;
      const row = update.get(rejected ? 'Rejected' : 'Approved', manager, new Date().toISOString(), reason, id);
      if (row) return present(row);
      if (!find.get(id)) throw new RequestError('Request not found.', 404);
      throw new RequestError('This request already has a decision.', 409);
    },
    close() {
      db.close();
    },
  };
}
