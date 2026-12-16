import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  LoaderCircle,
  Search,
  X,
} from 'lucide-react';
import { initials } from '../lib/format';

export function Logo() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      Wardwell<span className="brand-period">.</span>
    </div>
  );
}
export function Avatar({ name, small = false }) {
  const tone = (name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 5;
  return (
    <span aria-hidden="true" className={'avatar tone-' + tone + (small ? ' small' : '')}>
      {initials(name)}
    </span>
  );
}
export function Badge({ children }) {
  return (
    <span
      className={
        'badge badge-' +
        String(children)
          .toLowerCase()
          .replace(/[^a-z]/g, '')
      }
    >
      <i />
      {children}
    </span>
  );
}
export function PageTitle({ title, sub, action, back }) {
  return (
    <header className="page-heading">
      {back && (
        <Link className="back" to={back.to}>
          <ArrowLeft size={15} />
          {back.label}
        </Link>
      )}
      <div className="heading-line">
        <div>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}
export function Action({ children, icon: Icon, secondary = false, ...props }) {
  return (
    <button type="button" className={'btn ' + (secondary ? 'btn-light' : 'btn-primary')} {...props}>
      {Icon && <Icon size={16} />} {children}
    </button>
  );
}
export function ActionLink({ to, children }) {
  return (
    <Link className="text-action" to={to}>
      {children}
      <ArrowUpRight size={15} />
    </Link>
  );
}
export function State({ data, error, reload, children }) {
  if (error)
    return (
      <div role="alert" className="state-box">
        <CircleAlert size={22} />
        <p>{error}</p>
        <Action secondary onClick={reload}>
          Retry
        </Action>
      </div>
    );
  if (data === undefined)
    return (
      <div role="status" className="state-box">
        <LoaderCircle className="spin" size={21} />
        Loading workspace…
      </div>
    );
  return children(data);
}
export function Empty({ children = 'No records match your filters.' }) {
  return <div className="empty">{children}</div>;
}
export function FilterBar({ query, setQuery, placeholder = 'Search records', children }) {
  return (
    <div className="filter-bar">
      <label className="search">
        <Search size={16} />
        <input
          aria-label={placeholder}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {children}
    </div>
  );
}
export function StatusSelect({ value, setValue, options, all = 'All statuses' }) {
  return (
    <select
      aria-label={all}
      className="filter-select"
      value={value}
      onChange={(e) => setValue(e.target.value)}
    >
      <option value="">{all}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}
export function Table({ headers, rows, empty, pageSize = 12 }) {
  const [index, setIndex] = useState(0);
  const last = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  const page = Math.min(index, last);
  return (
    <>
      {rows.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {headers.map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>{rows.slice(page * pageSize, (page + 1) * pageSize)}</tbody>
          </table>
        </div>
      ) : (
        <Empty>{empty}</Empty>
      )}
      {rows.length > pageSize && (
        <div className="pager">
          <span>
            {page * pageSize + 1}–{Math.min(rows.length, (page + 1) * pageSize)} of {rows.length}
          </span>
          <button aria-label="Previous page" disabled={!page} onClick={() => setIndex(page - 1)}>
            <ChevronLeft size={16} />
          </button>
          <button
            aria-label="Next page"
            disabled={page === last}
            onClick={() => setIndex(page + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </>
  );
}
export function Dialog({ title, onClose, children, busy = false }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header>
        <h2 id={id}>{title}</h2>
        <button
          className="icon-button"
          type="button"
          disabled={busy}
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function FormDialog({ title, onClose, onSubmit, submit = 'Save changes', children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitRef = useRef(false);
  async function save(event) {
    event.preventDefault();
    if (submitRef.current) return;
    const form = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    submitRef.current = true;
    try {
      await onSubmit(Object.fromEntries(form), form);
    } catch (e) {
      setError(e.message);
    } finally {
      submitRef.current = false;
      setBusy(false);
    }
  }
  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <form onSubmit={save}>
        <div className="dialog-content">
          {children}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer>
          <Action secondary disabled={busy} onClick={onClose}>
            Cancel
          </Action>
          <Action type="submit" disabled={busy} icon={busy ? LoaderCircle : Check}>
            {busy ? 'Saving…' : submit}
          </Action>
        </footer>
      </form>
    </Dialog>
  );
}
export function Field({
  label,
  name,
  type = 'text',
  options,
  area = false,
  required = true,
  ...props
}) {
  const labelId = useId();
  const shared = { name, required, 'aria-labelledby': labelId, ...props };
  return (
    <label className="field">
      <span id={labelId}>{label}</span>
      {options ? (
        <select {...shared}>
          <option value="">Select an option</option>
          {options.map((o) =>
            typeof o === 'string' ? (
              <option key={o}>{o}</option>
            ) : (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ),
          )}
        </select>
      ) : area ? (
        <textarea rows={3} {...shared} />
      ) : (
        <input type={type} {...shared} />
      )}
    </label>
  );
}
export const matches = (query, ...values) =>
  values.some((v) =>
    String(v || '')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
export const recordOptions = (rows, label = (r) => r.name) =>
  (rows || []).map((r) => ({ value: r._id, label: label(r) }));
