import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BedDouble, Plus, Settings2 } from 'lucide-react';
import { api, useData } from '../lib/api';
import { useSession } from '../lib/session';
import {
  Action,
  Badge,
  Empty,
  Field,
  FilterBar,
  FormDialog,
  PageTitle,
  State,
  StatusSelect,
  matches,
} from '../components/ui';

export function Beds() {
  const list = useData('/beds'),
    [query, setQuery] = useState(''),
    [status, setStatus] = useState(''),
    [edit, setEdit] = useState(undefined),
    { user, notify } = useSession();
  return (
    <>
      <PageTitle
        title="Bed management"
        sub="Ward inventory and live bed availability"
        action={
          user.role === 'Admin' && (
            <Action icon={Plus} onClick={() => setEdit(null)}>
              Add bed
            </Action>
          )
        }
      />
      <FilterBar query={query} setQuery={setQuery} placeholder="Search ward, bed or patient">
        <StatusSelect
          value={status}
          setValue={setStatus}
          options={['Available', 'Occupied', 'Cleaning', 'Maintenance']}
        />
      </FilterBar>
      <State {...list}>
        {(rows) => {
          const filtered = rows.filter(
            (b) =>
              (!status || b.status === status) && matches(query, b.number, b.ward, b.patient?.name),
          );
          return filtered.length ? (
            [...new Set(filtered.map((b) => b.ward))].map((ward) => (
              <section key={ward} className="ward-section">
                <h2>{ward}</h2>
                <div className="card-grid">
                  {filtered
                    .filter((b) => b.ward === ward)
                    .map((b) => (
                      <article key={b._id} className="panel bed-card">
                        <div className="flex justify-between items-center">
                          <BedDouble size={22} />
                          <Badge>{b.status}</Badge>
                        </div>
                        <h3>{b.number}</h3>
                        <p>
                          Room {b.room} · {b.type}
                        </p>
                        <div className="bed-actions">
                          {b.status === 'Occupied' ? (
                            <Link className="text-action" to={'/admissions/' + b.admissionId}>
                              {b.patient.name}
                              <ArrowUpRight size={14} />
                            </Link>
                          ) : (
                            <>
                              {b.status === 'Available' && (
                                <Link className="text-action" to={'/admissions?new=1&bed=' + b._id}>
                                  Allocate bed <ArrowUpRight size={14} />
                                </Link>
                              )}
                              {user.role === 'Admin' && (
                                <button
                                  className="icon-button"
                                  aria-label={'Manage bed ' + b.number}
                                  onClick={() => setEdit(b)}
                                >
                                  <Settings2 size={15} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </article>
                    ))}
                </div>
              </section>
            ))
          ) : (
            <Empty />
          );
        }}
      </State>
      {edit !== undefined && (
        <FormDialog
          title={edit ? 'Manage bed ' + edit.number : 'Add bed'}
          onClose={() => setEdit(undefined)}
          onSubmit={async (data) => {
            await api(
              '/beds' + (edit ? '/' + edit._id + '/status' : ''),
              edit ? 'PATCH' : 'POST',
              data,
            );
            setEdit(undefined);
            list.reload();
            notify('Bed inventory updated.');
          }}
        >
          {edit ? (
            <Field
              label="Bed status"
              name="status"
              options={['Available', 'Cleaning', 'Maintenance']}
              defaultValue={edit.status}
            />
          ) : (
            <>
              <div className="form-grid">
                <Field label="Bed number" name="number" maxLength={30} />
                <Field label="Room" name="room" maxLength={30} />
              </div>
              <Field label="Ward" name="ward" maxLength={80} />
              <Field
                label="Bed type"
                name="type"
                options={['General', 'Semi-private', 'Private', 'Intensive care']}
              />
            </>
          )}
        </FormDialog>
      )}
    </>
  );
}
