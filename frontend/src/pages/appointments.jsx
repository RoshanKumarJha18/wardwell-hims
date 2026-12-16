import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BedDouble, Check, Plus, Stethoscope, Trash2 } from 'lucide-react';
import { api, useData } from '../lib/api';
import { useSession } from '../lib/session';
import { formatDate, timeLabel, today, weekDays } from '../lib/format';
import {
  Action,
  Badge,
  Field,
  FilterBar,
  FormDialog,
  PageTitle,
  State,
  StatusSelect,
  matches,
  recordOptions,
} from '../components/ui';
import { VisitTable } from '../components/visit-table';

function BookingForm({ patientId, visits, onClose, onSave }) {
  const patients = useData('/patients'),
    doctors = useData('/doctors');
  const [doctorId, setDoctor] = useState(''),
    [date, setDate] = useState(today());
  const doctor = doctors.data?.find((d) => d._id === doctorId);
  const slots = [];
  if (doctor && date && doctor.days.includes(new Date(date + 'T12:00:00Z').getUTCDay())) {
    for (let hour = 0; hour < 24; hour++)
      for (const minute of ['00', '30']) {
        const time = String(hour).padStart(2, '0') + ':' + minute;
        if (
          time >= doctor.start &&
          time < doctor.end &&
          !visits.some(
            (v) =>
              v.doctor._id === doctorId &&
              v.date === date &&
              v.time === time &&
              v.status !== 'Cancelled',
          )
        )
          slots.push({ value: time, label: timeLabel(time) });
      }
  }
  return (
    <FormDialog
      title="Book appointment"
      submit="Book appointment"
      onClose={onClose}
      onSubmit={async (data) => onSave(await api('/appointments', 'POST', data))}
    >
      <State {...patients}>
        {(rows) => (
          <Field
            label="Patient"
            name="patient"
            defaultValue={patientId || ''}
            options={recordOptions(rows, (r) => r.name + ' · ' + r.uhid)}
          />
        )}
      </State>
      <State {...doctors}>
        {(rows) => (
          <Field
            label="Doctor & department"
            name="doctor"
            value={doctorId}
            onChange={(e) => setDoctor(e.target.value)}
            options={recordOptions(rows, (r) => r.name + ' · ' + r.department)}
          />
        )}
      </State>
      {doctor && (
        <p className="form-hint">
          {doctor.days.map((i) => weekDays[i]).join(', ')} · {timeLabel(doctor.start)}–
          {timeLabel(doctor.end)} IST
        </p>
      )}
      <div className="form-grid">
        <Field
          label="Visit date"
          type="date"
          min={today()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          name="date"
        />
        <Field key={doctorId + date} label="Time slot (IST)" name="time" options={slots} />
      </div>
      {doctor && !slots.length && <p className="form-hint">No available slots on this date.</p>}
      <Field label="Reason for visit" name="reason" area maxLength={350} />
    </FormDialog>
  );
}
export function Appointments() {
  const visits = useData('/appointments'),
    [query, setQuery] = useState(''),
    [status, setStatus] = useState(''),
    [scope, setScope] = useState('Today');
  const [params, setParams] = useSearchParams(),
    { user, notify } = useSession(),
    navigate = useNavigate();
  return (
    <>
      <PageTitle
        title="Appointments"
        sub={
          user.role === 'Doctor'
            ? 'Your assigned outpatient visits'
            : 'Outpatient schedule and consultation records'
        }
        action={
          user.role !== 'Doctor' && (
            <Action icon={Plus} onClick={() => setParams({ new: '1' })}>
              Book appointment
            </Action>
          )
        }
      />
      <section className="panel">
        <div className="tab-row">
          {['Today', 'Upcoming', 'All visits'].map((t) => (
            <button className={scope === t ? 'selected' : ''} key={t} onClick={() => setScope(t)}>
              {t}
            </button>
          ))}
        </div>
        <FilterBar query={query} setQuery={setQuery} placeholder="Search patient, UHID or doctor">
          <StatusSelect
            value={status}
            setValue={setStatus}
            options={['Booked', 'Confirmed', 'Checked-in', 'Completed', 'Cancelled']}
          />
        </FilterBar>
        <State {...visits}>
          {(rows) => (
            <VisitTable
              dated={scope !== 'Today'}
              visits={rows
                .filter(
                  (v) =>
                    (!status || status === v.status) &&
                    matches(query, v.patient.name, v.patient.uhid, v.doctor.name) &&
                    (scope === 'All visits' ||
                      (scope === 'Today' ? v.date === today() : v.date > today())),
                )
                .sort((a, b) =>
                  scope === 'Upcoming'
                    ? a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
                    : 0,
                )}
            />
          )}
        </State>
      </section>
      {params.get('new') && user.role !== 'Doctor' && visits.data && (
        <BookingForm
          visits={visits.data}
          patientId={params.get('patient')}
          onClose={() => setParams({})}
          onSave={(v) => {
            notify('Appointment booked.');
            navigate('/appointments/' + v._id, { replace: true });
          }}
        />
      )}
    </>
  );
}
function ConsultForm({ visit, onClose, onSave }) {
  const [items, setItems] = useState([]);
  return (
    <FormDialog
      title="Record consultation"
      submit="Sign & complete visit"
      onClose={onClose}
      onSubmit={async (data) => {
        await api('/appointments/' + visit._id + '/consultation', 'POST', {
          ...data,
          prescription: items.map(({ name, instructions }) => ({ name, instructions })),
        });
        onSave();
      }}
    >
      <div className="callout">
        Signing completes this appointment and saves the consultation to {visit.patient.name}’s
        record.
      </div>
      <Field label="Symptoms" name="symptoms" area maxLength={1000} />
      <Field label="Diagnosis" name="diagnosis" maxLength={500} />
      <Field label="Visit notes" name="notes" area maxLength={1500} />
      <Field label="Advice" name="advice" area maxLength={1000} />
      <div className="flex items-center justify-between">
        <h3>Prescription items</h3>
        <button
          type="button"
          className="text-action"
          onClick={() =>
            setItems([...items, { id: crypto.randomUUID(), name: '', instructions: '' }])
          }
        >
          <Plus size={14} />
          Add item
        </button>
      </div>
      {items.map((item) => (
        <div className="rx-row" key={item.id}>
          {['name', 'instructions'].map((k) => (
            <label className="field" key={k}>
              <span>{k === 'name' ? 'Item name' : 'Instructions'}</span>
              <input
                required
                maxLength={k === 'name' ? 120 : 250}
                value={item[k]}
                onChange={(e) =>
                  setItems(
                    items.map((it) => (it.id === item.id ? { ...it, [k]: e.target.value } : it)),
                  )
                }
              />
            </label>
          ))}
          <button
            type="button"
            className="icon-button"
            aria-label="Remove prescription item"
            onClick={() => setItems(items.filter((it) => it.id !== item.id))}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </FormDialog>
  );
}
export function AppointmentDetail() {
  const { id } = useParams(),
    info = useData('/appointments/' + id),
    { user, notify } = useSession(),
    [dialog, setDialog] = useState('');
  function done(message) {
    setDialog('');
    info.reload();
    notify(message);
  }
  return (
    <State {...info}>
      {(v) => {
        const open = !['Cancelled', 'Completed'].includes(v.status),
          desk = user.role !== 'Doctor';
        return (
          <>
            <PageTitle
              title="Appointment details"
              sub={formatDate(v.date) + ' · ' + timeLabel(v.time) + ' IST'}
              back={{ label: 'Appointments', to: '/appointments' }}
              action={<Badge>{v.status}</Badge>}
            />
            <section className="panel profile-panel">
              <h2>
                <Link to={'/patients/' + v.patient._id}>{v.patient.name}</Link>
              </h2>
              <div className="facts">
                {Object.entries({
                  UHID: v.patient.uhid,
                  Doctor: v.doctor.name,
                  Department: v.department,
                  'Reason for visit': v.reason,
                }).map(([k, val]) => (
                  <div key={k}>
                    <small>{k}</small>
                    <strong>{val}</strong>
                  </div>
                ))}
              </div>
              <div className="actions">
                {open && user.role !== 'Reception' && (
                  <Action icon={Stethoscope} onClick={() => setDialog('consult')}>
                    Record consultation
                  </Action>
                )}
                {desk && open && (
                  <>
                    {v.status === 'Booked' && (
                      <Action secondary onClick={() => setDialog('Confirmed')}>
                        Confirm booking
                      </Action>
                    )}
                    {v.status !== 'Checked-in' && (
                      <Action secondary onClick={() => setDialog('Checked-in')}>
                        Check in
                      </Action>
                    )}
                    <button className="text-action muted" onClick={() => setDialog('Cancelled')}>
                      Cancel appointment
                    </button>
                  </>
                )}
                {v.status === 'Completed' && desk && (
                  <Link
                    className="btn btn-primary"
                    to={'/admissions?new=1&patient=' + v.patient._id + '&doctor=' + v.doctor._id}
                  >
                    <BedDouble size={16} />
                    Admit patient
                  </Link>
                )}
              </div>
            </section>
            {v.status === 'Completed' && (
              <section className="panel profile-panel">
                <h2>Consultation record</h2>
                <div className="narrative">
                  {['symptoms', 'diagnosis', 'notes', 'advice'].map((k) => (
                    <div key={k}>
                      <small>{k}</small>
                      <p>{v.consultation?.[k] || '—'}</p>
                    </div>
                  ))}
                </div>
                <h3>Prescription</h3>
                {v.consultation?.prescription?.length ? (
                  v.consultation.prescription.map((p, i) => (
                    <p key={i}>
                      {p.name} · {p.instructions}
                    </p>
                  ))
                ) : (
                  <p className="muted">No items prescribed.</p>
                )}
              </section>
            )}
            {dialog === 'consult' && (
              <ConsultForm
                visit={v}
                onClose={() => setDialog('')}
                onSave={() => done('Consultation signed. Visit completed.')}
              />
            )}
            {dialog && dialog !== 'consult' && (
              <FormDialog
                title={
                  dialog === 'Cancelled' ? 'Cancel this appointment?' : 'Update appointment status'
                }
                onClose={() => setDialog('')}
                submit={dialog === 'Cancelled' ? 'Cancel appointment' : 'Confirm change'}
                onSubmit={async () => {
                  await api('/appointments/' + id + '/status', 'PATCH', { status: dialog });
                  done('Appointment updated.');
                }}
              >
                <p>
                  {v.patient.name}’s appointment will be marked <strong>{dialog}</strong>.
                  {dialog === 'Cancelled' ? ' The time slot will reopen for bookings.' : ''}
                </p>
              </FormDialog>
            )}
          </>
        );
      }}
    </State>
  );
}
