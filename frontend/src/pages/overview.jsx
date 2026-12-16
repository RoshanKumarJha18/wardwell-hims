import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BedDouble, CalendarDays, IndianRupee, Plus, UsersRound } from 'lucide-react';
import { useData } from '../lib/api';
import { formatDate, money } from '../lib/format';
import { ActionLink, PageTitle, State } from '../components/ui';
import { VisitTable } from '../components/visit-table';

const bedColors = {
  Occupied: '#237965',
  Available: '#b9d996',
  Cleaning: '#efba66',
  Maintenance: '#d6ded9',
};
function FlowChart({ week }) {
  const [focus, setFocus] = useState(null);
  const max = Math.max(4, Math.ceil(Math.max(...week.map((d) => d.booked)) / 4) * 4);
  return (
    <section className="panel flow-panel">
      <div className="panel-head">
        <div>
          <h2>Appointment activity</h2>
          <p>Outpatient visits over the last 7 days</p>
        </div>
        <span className="range-chip">
          <CalendarDays size={13} /> Last 7 days
        </span>
      </div>
      <div className="chart-legend">
        <span>
          <i style={{ background: '#acd5bf' }} />
          Scheduled
        </span>
        <span>
          <i style={{ background: '#267963' }} />
          Completed
        </span>
      </div>
      <div className="plot">
        <div className="y-axis">
          {[4, 3, 2, 1, 0].map((n) => (
            <span key={n}>{(max * n) / 4}</span>
          ))}
        </div>
        <div className="plot-body">
          <div className="gridlines">
            {[0, 1, 2, 3, 4].map((n) => (
              <i key={n} />
            ))}
          </div>
          <div className="bars">
            {week.map((d, i) => (
              <button
                key={d.date}
                className="bar-day"
                onFocus={() => setFocus(i)}
                onBlur={() => setFocus(null)}
                onMouseEnter={() => setFocus(i)}
                onMouseLeave={() => setFocus(null)}
                onClick={() => setFocus(i)}
                aria-label={d.date + ' · ' + d.booked + ' scheduled, ' + d.completed + ' completed'}
              >
                <span style={{ height: (d.booked / max) * 100 + '%' }} />
                <span style={{ height: (d.completed / max) * 100 + '%' }} />
                {focus === i && (
                  <b className="bar-tip">
                    {d.booked} scheduled · {d.completed} completed
                  </b>
                )}
              </button>
            ))}
          </div>
          <div className="x-axis">
            {week.map((d) => (
              <span key={d.date}>{formatDate(d.date, { weekday: 'short' })}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
function BedChart({ counts }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  let start = 0;
  const segments = Object.entries(bedColors).map(([k, color]) => {
    const from = start;
    start += total ? (counts[k] / total) * 100 : 0;
    return color + ' ' + from + '% ' + start + '%';
  });
  return (
    <section className="panel bed-panel">
      <div className="panel-head">
        <div>
          <h2>Bed occupancy</h2>
          <p>Current capacity across all wards</p>
        </div>
        <Link className="row-link" aria-label="Open bed management" to="/beds">
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="bed-chart-body">
        <div
          className="donut"
          style={{ background: total ? 'conic-gradient(' + segments.join(',') + ')' : '#e4eae6' }}
        >
          <div>
            <strong>{total ? Math.round((counts.Occupied / total) * 100) : 0}%</strong>
            <small>occupied</small>
          </div>
        </div>
        <div className="donut-key">
          {Object.entries(bedColors).map(([key, color]) => (
            <div key={key}>
              <i style={{ background: color }} />
              <span>{key}</span>
              <b>{counts[key]}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="capacity-foot">
        <BedDouble size={15} />
        <b>{total}</b> beds in inventory
      </div>
    </section>
  );
}
export function Overview() {
  const query = useData('/overview');
  return (
    <State {...query}>
      {(d) => (
        <>
          <PageTitle
            title="Hospital overview"
            sub={formatDate(d.today, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            action={
              <Link className="btn btn-primary" to="/patients?new=1">
                <Plus size={17} /> Register patient
              </Link>
            }
          />
          <div className="stats">
            {[
              [
                'Total patients',
                d.patients,
                'Registered patients',
                UsersRound,
                'mint',
                '/patients',
              ],
              [
                'Appointments today',
                d.appointments,
                'On today’s schedule',
                CalendarDays,
                'blue',
                '/appointments',
              ],
              [
                'Active admissions',
                d.activeAdmissions,
                'Currently in care',
                BedDouble,
                'purple',
                '/admissions',
              ],
              [
                'Outstanding dues',
                money(d.dues),
                'Across inpatient bills',
                IndianRupee,
                'amber',
                '/billing',
              ],
            ].map(([label, value, note, Icon, color, to]) => (
              <Link className="stat" key={label} to={to}>
                <div className="stat-top">
                  <span className={'stat-icon ' + color}>
                    <Icon size={19} />
                  </span>
                  <ArrowUpRight size={15} />
                </div>
                <span className="stat-label">{label}</span>
                <strong>{value}</strong>
                <small>{note}</small>
              </Link>
            ))}
          </div>
          <div className="charts">
            <FlowChart week={d.week} />
            <BedChart counts={d.bedCounts} />
          </div>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>
                  Today’s appointments <span className="count">{d.todayVisits.length}</span>
                </h2>
                <p>Patients on the outpatient schedule</p>
              </div>
              <ActionLink to="/appointments">View schedule</ActionLink>
            </div>
            <VisitTable visits={d.todayVisits.slice(0, 5)} />
          </section>
        </>
      )}
    </State>
  );
}
