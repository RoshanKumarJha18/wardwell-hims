import { useState } from 'react';
import { Banknote, BedDouble, CircleAlert, Plus } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { api, useData } from '../lib/api';
import { useSession } from '../lib/session';
import { formatDate, localInput, money } from '../lib/format';
import { Action, Badge, Field, FormDialog, PageTitle, State, Table } from '../components/ui';

function ChargeForm({ stay, onClose, onSave }) {
  const rates = useData('/rates'),
    [selected, setSelected] = useState(0),
    [requestId] = useState(() => crypto.randomUUID());
  return (
    <FormDialog
      title="Add bill item"
      submit="Add charge"
      onClose={onClose}
      onSubmit={async (data) => {
        const rate = rates.data?.[selected];
        if (!rate) throw new Error('Wait for the charge catalogue to load.');
        onSave(
          await api('/admissions/' + stay._id + '/items', 'POST', {
            category: rate.category,
            description: data.description,
            unitPaise: Math.round(Number(data.price) * 100),
            quantity: Number(data.quantity),
            requestId,
          }),
        );
      }}
    >
      <State {...rates}>
        {(rows) => (
          <>
            <Field
              label="Charge category"
              name="rate"
              value={String(selected)}
              onChange={(e) => setSelected(Number(e.target.value))}
              options={rows.map((r, i) => ({ value: String(i), label: r.category }))}
            />
            <div key={selected} className="form-stack">
              <Field
                label="Description"
                name="description"
                defaultValue={rows[selected].description}
                maxLength={160}
              />
              <div className="form-grid">
                <Field
                  label="Unit price (₹)"
                  name="price"
                  type="number"
                  min=".01"
                  max="1000000"
                  step=".01"
                  defaultValue={rows[selected].unitPaise / 100}
                />
                <Field
                  label="Quantity"
                  name="quantity"
                  type="number"
                  min="1"
                  max="999"
                  step="1"
                  defaultValue="1"
                />
              </div>
            </div>
          </>
        )}
      </State>
    </FormDialog>
  );
}
function PaymentForm({ stay, onClose, onSave }) {
  const [requestId] = useState(() => crypto.randomUUID());
  return (
    <FormDialog
      title="Record payment"
      submit="Confirm payment"
      onClose={onClose}
      onSubmit={async (data) =>
        onSave(
          await api('/admissions/' + stay._id + '/payments', 'POST', {
            amountPaise: Math.round(Number(data.amount) * 100),
            mode: data.mode,
            reference: data.reference,
            requestId,
          }),
        )
      }
    >
      <div className="bill-highlight">
        <span>Outstanding balance</span>
        <strong>{money(stay.bill.balance)}</strong>
      </div>
      <div className="form-grid">
        <Field
          label="Payment amount (₹)"
          name="amount"
          type="number"
          min=".01"
          max={stay.bill.balance / 100}
          step=".01"
          defaultValue={stay.bill.balance / 100}
        />
        <Field
          label="Payment mode"
          name="mode"
          options={['Cash', 'Card', 'UPI', 'Bank transfer']}
        />
      </div>
      <Field label="Reference (optional)" name="reference" required={false} maxLength={100} />
    </FormDialog>
  );
}
function DischargeForm({ stay, onClose, onSave }) {
  const [time] = useState(() =>
    localInput(new Date(Math.max(Date.now(), new Date(stay.admittedAt).getTime()))),
  );
  const blocked = stay.bill.balance > 0 || !stay.items.length;
  if (blocked)
    return (
      <FormDialog
        title="Discharge review"
        submit="Return to bill"
        onClose={onClose}
        onSubmit={onClose}
      >
        <div className="bill-highlight">
          <span>Outstanding balance</span>
          <strong>{money(stay.bill.balance)}</strong>
        </div>
        <div className="warning">
          <CircleAlert size={19} />
          {stay.items.length
            ? 'Settle the outstanding balance before discharge.'
            : 'Add at least one bill item and settle the bill before discharge.'}
        </div>
      </FormDialog>
    );
  return (
    <FormDialog
      title="Finalise discharge"
      submit="Confirm discharge & release bed"
      onClose={onClose}
      onSubmit={async (data) => {
        const when = new Date(data.dischargedAt);
        // Minute-precision inputs may truncate seconds from a just-created admission.
        if (localInput(new Date(stay.admittedAt)) === data.dischargedAt)
          when.setTime(Math.max(+when, +new Date(stay.admittedAt)));
        onSave(
          await api('/admissions/' + stay._id + '/discharge', 'POST', {
            ...data,
            dischargedAt: when.toISOString(),
          }),
        );
      }}
    >
      <div className="callout">
        Final bill {money(stay.bill.total)} · Balance {money(stay.bill.balance)}. Confirming closes
        the bill and releases bed {stay.bed.number}.
      </div>
      <Field
        label="Discharge time (your local time)"
        name="dischargedAt"
        type="datetime-local"
        min={localInput(new Date(stay.admittedAt))}
        max={localInput()}
        defaultValue={time}
      />
      <Field label="Discharge diagnosis" name="diagnosis" maxLength={500} />
      <Field label="Discharge summary" name="summary" area maxLength={1500} />
      <Field label="Discharge advice" name="advice" area maxLength={1000} />
      <Field label="Follow-up plan" name="followUp" maxLength={400} />
    </FormDialog>
  );
}
export function StayDetail() {
  const { id } = useParams(),
    info = useData('/admissions/' + id),
    { user, notify } = useSession(),
    [dialog, setDialog] = useState('');
  function finish(message) {
    setDialog('');
    info.reload();
    notify(message);
  }
  return (
    <State {...info}>
      {(s) => {
        const finance = ['Admin', 'Billing'].includes(user.role) && s.active;
        return (
          <>
            <PageTitle
              title={s.patient.name}
              sub={s.patient.uhid + ' · Inpatient record'}
              back={{
                to: user.role === 'Billing' ? '/billing' : '/admissions',
                label: user.role === 'Billing' ? 'Billing' : 'Admissions',
              }}
              action={<Badge>{s.status}</Badge>}
            />
            <section className="panel profile-panel">
              <h2>Admission details</h2>
              <div className="facts">
                {Object.entries({
                  Bed: s.bed.ward + ' · ' + s.bed.number,
                  'Attending doctor': s.doctor.name,
                  Department: s.department,
                  Admitted:
                    formatDate(s.admittedAt, { dateStyle: 'medium', timeStyle: 'short' }) + ' IST',
                  Reason: s.reason,
                }).map(([k, v]) => (
                  <div key={k}>
                    <small>{k}</small>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Itemised bill</h2>
                  <p>Inpatient charges and settlement</p>
                </div>
                <Badge>{s.bill.status}</Badge>
              </div>
              <div className="bill-metrics">
                {[
                  ['Bill total', s.bill.total],
                  ['Paid to date', s.bill.paid],
                  ['Outstanding balance', s.bill.balance],
                ].map(([k, v]) => (
                  <div key={k}>
                    <small>{k}</small>
                    <strong>{money(v)}</strong>
                  </div>
                ))}
              </div>
              <Table
                headers={['Description', 'Category', 'Qty', 'Unit price', 'Amount']}
                empty="No charges yet. Add a room charge or another service to start the bill."
                rows={s.items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.description}</strong>
                    </td>
                    <td>{item.category}</td>
                    <td>{item.quantity}</td>
                    <td>{money(item.unitPaise)}</td>
                    <td>{money(item.quantity * item.unitPaise)}</td>
                  </tr>
                ))}
              />
              {finance && (
                <div className="panel-actions">
                  <Action secondary icon={Plus} onClick={() => setDialog('item')}>
                    Add bill item
                  </Action>
                  <Action
                    icon={Banknote}
                    disabled={!s.bill.balance}
                    onClick={() => setDialog('payment')}
                  >
                    Record payment
                  </Action>
                </div>
              )}
            </section>
            <section className="panel">
              <div className="panel-head">
                <h2>Payment history</h2>
              </div>
              <Table
                headers={['Date', 'Mode', 'Reference', 'Amount']}
                empty="No payments recorded."
                rows={s.payments.map((p) => (
                  <tr key={p._id}>
                    <td>{formatDate(p.paidAt)}</td>
                    <td>{p.mode}</td>
                    <td>{p.reference || '—'}</td>
                    <td>{money(p.amountPaise)}</td>
                  </tr>
                ))}
              />
            </section>
            <section className="panel profile-panel">
              <h2>Discharge</h2>
              {s.active ? (
                <div className="discharge-line">
                  <p>Review the final bill and record the discharge summary.</p>
                  {user.role !== 'Billing' && (
                    <Action secondary icon={BedDouble} onClick={() => setDialog('discharge')}>
                      Review discharge
                    </Action>
                  )}
                </div>
              ) : (
                <>
                  <p className="form-hint">
                    {formatDate(s.discharge.dischargedAt, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    IST · Signed by {s.discharge.signedBy} · Bed released
                  </p>
                  <div className="narrative">
                    {Object.entries({
                      Diagnosis: s.discharge.diagnosis,
                      Summary: s.discharge.summary,
                      Advice: s.discharge.advice,
                      'Follow-up': s.discharge.followUp,
                    }).map(([k, v]) => (
                      <div key={k}>
                        <small>{k}</small>
                        <p>{v}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
            {dialog === 'item' && (
              <ChargeForm
                stay={s}
                onClose={() => setDialog('')}
                onSave={() => finish('Charge added to bill.')}
              />
            )}
            {dialog === 'payment' && (
              <PaymentForm
                stay={s}
                onClose={() => setDialog('')}
                onSave={() => finish('Payment recorded.')}
              />
            )}
            {dialog === 'discharge' && (
              <DischargeForm
                stay={s}
                onClose={() => setDialog('')}
                onSave={() => finish('Discharge completed. Bed released.')}
              />
            )}
          </>
        );
      }}
    </State>
  );
}
