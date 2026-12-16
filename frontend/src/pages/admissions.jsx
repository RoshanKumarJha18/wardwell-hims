import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { api, useData } from '../lib/api';
import { useSession } from '../lib/session';
import { formatDate, localInput, money } from '../lib/format';
import {
  Action,
  Avatar,
  Badge,
  Field,
  FilterBar,
  FormDialog,
  PageTitle,
  State,
  StatusSelect,
  Table,
  matches,
  recordOptions,
} from '../components/ui';

function AdmissionForm({ params, onClose, onSave }) {
  const patients = useData('/patients'),
    doctors = useData('/doctors'),
    beds = useData('/beds');
  const [admittedAt] = useState(() => localInput());
  return (
    <FormDialog
      title="Admit patient"
      submit="Admit & allocate bed"
      onClose={onClose}
      onSubmit={async (data) => {
        onSave(
          await api('/admissions', 'POST', {
            ...data,
            admittedAt: new Date(data.admittedAt).toISOString(),
          }),
        );
      }}
    >
      <State {...patients}>
        {(rows) => (
          <Field
            label="Patient"
            name="patient"
            options={recordOptions(rows, (r) => r.name + ' · ' + r.uhid)}
            defaultValue={params.get('patient') || ''}
          />
        )}
      </State>
      <State {...doctors}>
        {(rows) => (
          <Field
            label="Attending doctor & department"
            name="doctor"
            options={recordOptions(rows, (r) => r.name + ' · ' + r.department)}
            defaultValue={params.get('doctor') || ''}
          />
        )}
      </State>
      <State {...beds}>
        {(rows) => (
          <Field
            label="Available bed"
            name="bed"
            defaultValue={params.get('bed') || ''}
            options={recordOptions(
              rows.filter((b) => b.status === 'Available'),
              (b) => b.ward + ' · ' + b.number + ' · ' + b.type,
            )}
          />
        )}
      </State>
      <Field
        label="Admission time (your local time)"
        name="admittedAt"
        type="datetime-local"
        max={localInput()}
        defaultValue={admittedAt}
      />
      <Field label="Reason for admission" name="reason" area maxLength={500} />
    </FormDialog>
  );
}
export function Admissions({ billing = false }) {
  const list = useData('/admissions'),
    [query, setQuery] = useState(''),
    [status, setStatus] = useState('');
  const [params, setParams] = useSearchParams(),
    { notify } = useSession(),
    navigate = useNavigate();
  return (
    <>
      <PageTitle
        title={billing ? 'Billing' : 'Admissions'}
        sub={
          billing
            ? 'Itemised inpatient bills, payments and outstanding balances'
            : 'Current inpatients and completed hospital stays'
        }
        action={
          !billing && (
            <Action icon={Plus} onClick={() => setParams({ new: '1' })}>
              Admit patient
            </Action>
          )
        }
      />
      <section className="panel">
        <FilterBar query={query} setQuery={setQuery} placeholder="Search patient, UHID or bed">
          <StatusSelect
            value={status}
            setValue={setStatus}
            options={billing ? ['Unpaid', 'Partially Paid', 'Paid'] : ['Admitted', 'Discharged']}
          />
        </FilterBar>
        <State {...list}>
          {(rows) => (
            <Table
              headers={
                billing
                  ? ['Patient', 'Bill total', 'Paid', 'Balance', 'Status', '']
                  : ['Patient', 'Ward / Bed', 'Attending doctor', 'Admitted', 'Status', '']
              }
              rows={rows
                .filter(
                  (s) =>
                    matches(query, s.patient.name, s.patient.uhid, s.bed.number) &&
                    (!status || status === (billing ? s.bill.status : s.status)),
                )
                .map((s) => (
                  <tr key={s._id}>
                    <td>
                      <Link className="person" to={'/admissions/' + s._id}>
                        <Avatar name={s.patient.name} />
                        <span>
                          <strong>{s.patient.name}</strong>
                          <small>{s.patient.uhid}</small>
                        </span>
                      </Link>
                    </td>
                    {billing ? (
                      <>
                        <td>{money(s.bill.total)}</td>
                        <td>{money(s.bill.paid)}</td>
                        <td>
                          <strong>{money(s.bill.balance)}</strong>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>
                          <div className="stack">
                            <strong>{s.bed.number}</strong>
                            <small>{s.bed.ward}</small>
                          </div>
                        </td>
                        <td>{s.doctor.name}</td>
                        <td>{formatDate(s.admittedAt)}</td>
                      </>
                    )}
                    <td>
                      <Badge>{billing ? s.bill.status : s.status}</Badge>
                    </td>
                    <td>
                      <Link
                        className="row-link"
                        aria-label={'Open record for ' + s.patient.name}
                        to={'/admissions/' + s._id}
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
      {!billing && params.get('new') && (
        <AdmissionForm
          params={params}
          onClose={() => setParams({})}
          onSave={(s) => {
            notify('Patient admitted. Bed ' + s.bed.number + ' allocated.');
            navigate('/admissions/' + s._id, { replace: true });
          }}
        />
      )}
    </>
  );
}
