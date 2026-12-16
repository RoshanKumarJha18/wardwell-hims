import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BedDouble, CalendarPlus, ChevronRight, Pencil, Plus } from 'lucide-react';
import { api, useData } from '../lib/api';
import { useSession } from '../lib/session';
import { age, formatDate, money, today } from '../lib/format';
import {
  Action,
  Avatar,
  Badge,
  Empty,
  Field,
  FilterBar,
  FormDialog,
  PageTitle,
  State,
  Table,
  matches,
} from '../components/ui';
import { VisitTable } from '../components/visit-table';

function PatientForm({ patient, onClose, onSave }) {
  return (
    <FormDialog
      title={patient ? 'Edit patient' : 'Register patient'}
      onClose={onClose}
      submit={patient ? 'Save changes' : 'Register patient'}
      onSubmit={async (data) => {
        const saved = await api(
          '/patients' + (patient ? '/' + patient._id : ''),
          patient ? 'PUT' : 'POST',
          data,
        );
        onSave(saved);
      }}
    >
      <Field label="Full name" name="name" defaultValue={patient?.name} maxLength={100} autoFocus />
      <div className="form-grid">
        <Field
          label="Date of birth"
          name="dob"
          type="date"
          min="1900-01-01"
          max={today()}
          defaultValue={patient?.dob}
        />
        <Field
          label="Gender"
          name="gender"
          options={['Female', 'Male', 'Other', 'Prefer not to say']}
          defaultValue={patient?.gender}
        />
      </div>
      <div className="form-grid">
        <Field
          label="Phone number"
          name="phone"
          type="tel"
          minLength={7}
          maxLength={22}
          defaultValue={patient?.phone}
        />
        <Field
          label="Emergency contact number"
          name="emergencyContact"
          type="tel"
          minLength={7}
          maxLength={22}
          defaultValue={patient?.emergencyContact}
        />
      </div>
      <Field label="Address" name="address" area maxLength={350} defaultValue={patient?.address} />
    </FormDialog>
  );
}
export function Patients() {
  const records = useData('/patients'),
    [query, setQuery] = useState(''),
    [params, setParams] = useSearchParams();
  const { user, notify } = useSession(),
    navigate = useNavigate(),
    desk = user.role !== 'Doctor';
  return (
    <>
      <PageTitle
        title="Patients"
        sub="Registration and longitudinal patient records"
        action={
          desk && (
            <Action icon={Plus} onClick={() => setParams({ new: '1' })}>
              Register patient
            </Action>
          )
        }
      />
      <section className="panel">
        <FilterBar query={query} setQuery={setQuery} placeholder="Search name, UHID or phone" />
        <State {...records}>
          {(rows) => (
            <Table
              headers={['Patient', 'Age / Gender', 'Phone', 'Registered', '']}
              rows={rows
                .filter((r) => matches(query, r.name, r.uhid, r.phone))
                .map((r) => (
                  <tr key={r._id}>
                    <td>
                      <Link className="person" to={'/patients/' + r._id}>
                        <Avatar name={r.name} />
                        <span>
                          <strong>{r.name}</strong>
                          <small>{r.uhid}</small>
                        </span>
                      </Link>
                    </td>
                    <td>
                      {age(r.dob)} years · {r.gender}
                    </td>
                    <td>{r.phone}</td>
                    <td>{formatDate(r.createdAt)}</td>
                    <td>
                      <Link
                        className="row-link"
                        aria-label={'Open ' + r.name}
                        to={'/patients/' + r._id}
                      >
                        <ChevronRight size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
            />
          )}
        </State>
      </section>
      {desk && params.get('new') && (
        <PatientForm
          onClose={() => setParams({})}
          onSave={(p) => {
            notify('Patient registered · ' + p.uhid);
            navigate('/patients/' + p._id, { replace: true });
          }}
        />
      )}
    </>
  );
}
export function PatientProfile() {
  const { id } = useParams(),
    info = useData('/patients/' + id),
    { user, notify } = useSession(),
    [editing, setEditing] = useState(false);
  return (
    <State {...info}>
      {({ patient: p, visits, stays }) => (
        <>
          <PageTitle
            title={p.name}
            sub={p.uhid + ' · Patient record'}
            back={{ to: '/patients', label: 'Patients' }}
            action={
              user.role !== 'Doctor' && (
                <Action secondary icon={Pencil} onClick={() => setEditing(true)}>
                  Edit patient
                </Action>
              )
            }
          />
          <section className="panel profile-panel">
            <h2>Patient details</h2>
            <div className="facts">
              {Object.entries({
                'Date of birth': formatDate(p.dob) + ' · ' + age(p.dob) + ' years',
                Gender: p.gender,
                Phone: p.phone,
                'Emergency contact': p.emergencyContact,
                Address: p.address,
              }).map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            {user.role !== 'Doctor' && (
              <div className="actions">
                <Link className="btn btn-primary" to={'/appointments?new=1&patient=' + id}>
                  <CalendarPlus size={16} /> Book appointment
                </Link>
                {!stays.some((s) => s.active) && (
                  <Link className="btn btn-light" to={'/admissions?new=1&patient=' + id}>
                    <BedDouble size={16} /> Admit patient
                  </Link>
                )}
              </div>
            )}
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>
                Appointment history <span className="count">{visits.length}</span>
              </h2>
            </div>
            <VisitTable dated visits={visits} />
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>Admissions &amp; discharge history</h2>
            </div>
            {stays.length ? (
              stays.map((s) => (
                <div className="history-row" key={s._id}>
                  <div className="stack">
                    <strong>
                      {s.bed.ward} · {s.bed.number}
                    </strong>
                    <small>
                      {formatDate(s.admittedAt)} · {s.doctor.name}
                    </small>
                    {!s.active && (
                      <small>
                        Discharged {formatDate(s.discharge.dischargedAt)} · {s.discharge.summary}
                      </small>
                    )}
                  </div>
                  <Badge>{s.status}</Badge>
                  {user.role !== 'Doctor' && (
                    <Link className="text-action" to={'/admissions/' + s._id}>
                      {money(s.bill.balance)} due <ChevronRight size={16} />
                    </Link>
                  )}
                </div>
              ))
            ) : (
              <Empty>No inpatient stays recorded.</Empty>
            )}
          </section>
          {editing && (
            <PatientForm
              patient={p}
              onClose={() => setEditing(false)}
              onSave={() => {
                setEditing(false);
                info.reload();
                notify('Patient details updated.');
              }}
            />
          )}
        </>
      )}
    </State>
  );
}
