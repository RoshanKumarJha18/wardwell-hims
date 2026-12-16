import { useState } from 'react';
import { Pencil, Plus, Clock3 } from 'lucide-react';
import { api, useData } from '../lib/api';
import { useSession } from '../lib/session';
import { timeLabel, weekDays } from '../lib/format';
import {
  Action,
  Avatar,
  Empty,
  Field,
  FilterBar,
  FormDialog,
  PageTitle,
  State,
  matches,
} from '../components/ui';

function DoctorForm({ doctor, onClose, onSave }) {
  return (
    <FormDialog
      title={doctor ? 'Edit doctor' : 'Add doctor'}
      onClose={onClose}
      onSubmit={async (data, form) => {
        data.days = form.getAll('days').map(Number);
        if (!data.days.length) throw new Error('Choose at least one available day.');
        await api('/doctors' + (doctor ? '/' + doctor._id : ''), doctor ? 'PUT' : 'POST', data);
        onSave();
      }}
    >
      <Field label="Doctor name" name="name" maxLength={100} defaultValue={doctor?.name} />
      <div className="form-grid">
        <Field
          label="Department"
          name="department"
          maxLength={80}
          defaultValue={doctor?.department}
        />
        <Field
          label="Speciality"
          name="speciality"
          maxLength={100}
          defaultValue={doctor?.speciality}
        />
      </div>
      <fieldset>
        <legend>Available days</legend>
        <div className="weekday-inputs">
          {weekDays.map((day, i) => (
            <label key={day}>
              <input
                type="checkbox"
                name="days"
                value={i}
                defaultChecked={(doctor?.days || [1, 2, 3, 4, 5]).includes(i)}
              />
              {day}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-grid">
        <Field
          label="Start time (IST)"
          name="start"
          type="time"
          step="1800"
          defaultValue={doctor?.start || '09:00'}
        />
        <Field
          label="End time (IST)"
          name="end"
          type="time"
          step="1800"
          defaultValue={doctor?.end || '17:00'}
        />
      </div>
    </FormDialog>
  );
}
export function Doctors() {
  const list = useData('/doctors'),
    [query, setQuery] = useState(''),
    [edit, setEdit] = useState(undefined),
    { user, notify } = useSession();
  return (
    <>
      <PageTitle
        title="Doctors"
        sub="Specialities, departments and outpatient availability"
        action={
          user.role === 'Admin' && (
            <Action icon={Plus} onClick={() => setEdit(null)}>
              Add doctor
            </Action>
          )
        }
      />
      <FilterBar query={query} setQuery={setQuery} placeholder="Search doctor or department" />
      <State {...list}>
        {(rows) => {
          const found = rows.filter((d) => matches(query, d.name, d.department, d.speciality));
          return found.length ? (
            <div className="card-grid">
              {found.map((d) => (
                <article className="panel doctor-card" key={d._id}>
                  <div className="flex items-center justify-between">
                    <Avatar name={d.name} />
                    {user.role === 'Admin' && (
                      <button
                        className="icon-button"
                        aria-label={'Edit ' + d.name}
                        onClick={() => setEdit(d)}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                  </div>
                  <h2>{d.name}</h2>
                  <p>
                    {d.department} · {d.speciality}
                  </p>
                  <div className="doctor-time">
                    <Clock3 size={14} />
                    {timeLabel(d.start)} – {timeLabel(d.end)} IST
                  </div>
                  <div className="days">
                    {weekDays.map((day, i) => (
                      <span key={day} className={d.days.includes(i) ? 'available' : ''}>
                        {day}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty />
          );
        }}
      </State>
      {edit !== undefined && (
        <DoctorForm
          doctor={edit}
          onClose={() => setEdit(undefined)}
          onSave={() => {
            setEdit(undefined);
            list.reload();
            notify('Doctor profile saved.');
          }}
        />
      )}
    </>
  );
}
