import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Avatar, Badge, Table } from './ui';
import { timeLabel, formatDate } from '../lib/format';

export function VisitTable({ visits, dated = false }) {
  return (
    <Table
      headers={[...(dated ? ['Date'] : []), 'Patient', 'Time', 'Doctor', 'Status', '']}
      empty="No appointments scheduled for this view."
      rows={visits.map((v) => (
        <tr key={v._id}>
          {dated && <td>{formatDate(v.date, { day: 'numeric', month: 'short' })}</td>}
          <td>
            <Link className="person" to={'/patients/' + v.patient._id}>
              <Avatar name={v.patient.name} />
              <span>
                <strong>{v.patient.name}</strong>
                <small>{v.patient.uhid}</small>
              </span>
            </Link>
          </td>
          <td className="tabular-nums">{timeLabel(v.time)}</td>
          <td>
            <div className="stack">
              <strong>{v.doctor.name}</strong>
              <small>{v.department}</small>
            </div>
          </td>
          <td>
            <Badge>{v.status}</Badge>
          </td>
          <td>
            <Link
              className="row-link"
              aria-label={'Open appointment for ' + v.patient.name}
              to={'/appointments/' + v._id}
            >
              <ChevronRight size={17} />
            </Link>
          </td>
        </tr>
      ))}
    />
  );
}
