import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Search, Print, Download, OpenInNew } from '@mui/icons-material';
import { correspondenceApi } from '../services/api';
import { setActive, setSelectedLetterId } from '../features/uiSlice';
import { formatMarathiDate, fromMarathiDigits, toMarathiDigits } from '../utils/marathi';

const STATUS_LABEL = {
  PENDING: 'प्रलंबित',
  APPROVED: 'निकाली',
  REJECTED: 'निकाली',
  RETURNED: 'निकाली',
  DISPATCHED: 'निकाली',
};

const URGENCY_LABEL = {
  OVERDUE: 'मुदत उलटली',
  TODAY: 'आजचे स्मरणपत्र',
  UPCOMING: 'आगामी',
};

export default function Reports({ mode, user }) {
  const dispatch = useDispatch();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [serialQuery, setSerialQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [receivedFromDate, setReceivedFromDate] = useState('');
  const [receivedToDate, setReceivedToDate] = useState('');
  const [karyasanFilter, setKaryasanFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(mode === 'pending' ? 'PENDING' : 'ALL');

  const isReminders = mode === 'reminders';
  const isKaryasan = user?.role === 'KARYASAN';
  const registerName = user?.role === 'OUTWARD' && !isReminders ? 'जावक' : 'आवक';

  useEffect(() => {
    setStatusFilter(mode === 'pending' ? 'PENDING' : 'ALL');
    if (!isReminders) {
      setReceivedFromDate('');
      setReceivedToDate('');
    }
    setLoading(true);
    setError('');
    const promise = isReminders
      ? correspondenceApi.reminders()
      : correspondenceApi.list(user?.role === 'OUTWARD' ? 'OUTWARD' : 'INWARD');
    promise
      .then((data) => {
        setRows(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        setRows([]);
        setError(err.message || 'माहिती लोड करता आली नाही.');
      })
      .finally(() => setLoading(false));
  }, [mode, isReminders, user]);

  const karyasanOptions = useMemo(() => {
    return [...new Set(rows.map((r) => r.karyasan).filter(Boolean))];
  }, [rows]);

  const filtered = useMemo(() => {
    const normalize = (value) => fromMarathiDigits(value).trim().toLowerCase();
    const query = normalize(q);
    const serialSearch = normalize(serialQuery);
    return rows.filter((r) => {
      if (karyasanFilter !== 'ALL' && r.karyasan !== karyasanFilter) return false;
      if (!isReminders && statusFilter !== 'ALL') {
        const isPending = r.status === 'PENDING';
        if (statusFilter === 'PENDING' ? !isPending : isPending) return false;
      }
      const receivedDate = r.receivedDate || '';
      if (serialSearch && !normalize(r.serialNumber || '').includes(serialSearch)) return false;
      if (receivedFromDate && (!receivedDate || receivedDate < receivedFromDate)) return false;
      if (receivedToDate && (!receivedDate || receivedDate > receivedToDate)) return false;
      const dateValue = isReminders ? r.reminderDate : r.receivedDate;
      if (fromDate && (!dateValue || dateValue < fromDate)) return false;
      if (toDate && (!dateValue || dateValue > toDate)) return false;
      if (!query) return true;
      return [r.serialNumber, r.letterNumber, r.receivedDate, r.subject, r.karyasan, r.sender, r.remarks]
        .filter(Boolean)
        .map(normalize)
        .join(' ')
        .includes(query);
    });
  }, [
    rows,
    q,
    serialQuery,
    fromDate,
    toDate,
    receivedFromDate,
    receivedToDate,
    karyasanFilter,
    statusFilter,
    isReminders,
  ]);

  function openInKaryasan(letterId) {
    dispatch(setSelectedLetterId(letterId));
    dispatch(setActive('karyasan'));
  }

  const title =
    mode === 'pending'
      ? 'प्रलंबित पत्रांची यादी'
      : mode === 'reminders'
        ? 'स्मरणपत्र यादी'
        : 'शिल्लक पत्र अहवाल';

  return (
    <section className="panel report-panel">
      <div className="print-official-header print-only">
        <h2>{user?.officeName || 'आदिवासी विकास आयुक्तालय, महाराष्ट्र राज्य'}</h2>
        <p>
          {user?.regionName || 'नाशिक'} · वर्ष {toMarathiDigits(user?.activeYear || 2027)} · {title}
        </p>
      </div>
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          <p>
            {isReminders
              ? 'प्रलंबित पत्रांवर लावलेली स्मरणपत्रे — आजची व मुदत उलटलेली पत्रे वर दर्शविली आहेत.'
              : 'कार्यासन, स्थिती आणि दिनांकानुसार पत्रांची माहिती.'}
          </p>
        </div>
        <div className="report-actions">
          <button className="btn secondary" onClick={() => window.print()}>
            <Print /> छापा
          </button>
          <button className="btn secondary" onClick={() => window.print()}>
            <Download /> PDF जतन करा
          </button>
        </div>
      </div>

      <div className="filters">
        <label>
          {isReminders ? 'स्मरणपत्र दिनांकापासून' : `${registerName} दिनांकापासून`}
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </label>
        <label>
          {isReminders ? 'स्मरणपत्र दिनांकापर्यंत' : `${registerName} दिनांकापर्यंत`}
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </label>
        {isReminders && (
          <>
            <label>
              आवक दिनांकापासून
              <input
                type="date"
                value={receivedFromDate}
                onChange={(e) => setReceivedFromDate(e.target.value)}
              />
            </label>
            <label>
              आवक दिनांकापर्यंत
              <input
                type="date"
                value={receivedToDate}
                onChange={(e) => setReceivedToDate(e.target.value)}
              />
            </label>
          </>
        )}
        <label>
          {registerName} क्रमांक
          <input
            type="text"
            inputMode="numeric"
            placeholder="क्रमांक शोधा"
            value={serialQuery}
            onChange={(e) => setSerialQuery(e.target.value)}
          />
        </label>
        <label>
          कार्यासन
          <select value={karyasanFilter} onChange={(e) => setKaryasanFilter(e.target.value)}>
            <option value="ALL">सर्व कार्यासने</option>
            {karyasanOptions.map((opt) => (
              <option key={opt} value={opt}>
                {toMarathiDigits(opt)}
              </option>
            ))}
          </select>
        </label>
        {!isReminders && (
          <label>
            स्थिती
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">सर्व स्थिती</option>
              <option value="PENDING">प्रलंबित</option>
              <option value="APPROVED">निकाली</option>
            </select>
          </label>
        )}
      </div>

      <div className="toolbar">
        <div className="searchbox searchbox-wide">
          <Search fontSize="small" />
          <input
            placeholder={`${registerName} क्रमांक / पत्र क्रमांक / विषय / कार्यासन शोधा`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <span className="tag">एकूण {toMarathiDigits(filtered.length)} नोंदी</span>
      </div>

      {error && <div className="form-message error">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{registerName} क्रमांक</th>
              <th>विषय</th>
              <th>सध्याचे कार्यासन</th>
              {isReminders ? (
                <>
                  <th>स्मरणपत्र दिनांक</th>
                  <th>{registerName} दिनांक</th>
                  <th>तातडी</th>
                </>
              ) : (
                <>
                  <th>स्थिती</th>
                  <th>{registerName} दिनांक</th>
                </>
              )}
              {isKaryasan && <th>कृती</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.letterId || r.id}
                className={
                  isReminders && (r.urgency === 'OVERDUE' || r.urgency === 'TODAY')
                    ? 'reminder-due-row'
                    : ''
                }
              >
                <td><b>{toMarathiDigits(r.serialNumber)}</b></td>
                <td className="subject-cell">{r.subject}</td>
                <td>{toMarathiDigits(r.karyasan)}</td>
                {isReminders ? (
                  <>
                    <td>{formatMarathiDate(r.reminderDate)}</td>
                    <td>{formatMarathiDate(r.receivedDate)}</td>
                    <td>
                      <span
                        className={`status ${
                          r.urgency === 'OVERDUE'
                            ? 'overdue'
                            : r.urgency === 'TODAY'
                              ? 'today'
                              : 'progress-status'
                        }`}
                      >
                        {URGENCY_LABEL[r.urgency] || r.urgency}
                      </span>
                    </td>
                  </>
                ) : (
                  <>
                    <td>
                      <span
                        className={`status ${
                          r.status === 'PENDING' ? 'pending' : 'done'
                        }`}
                      >
                        {STATUS_LABEL[r.status] || r.status}
                      </span>
                    </td>
                    <td>{formatMarathiDate(r.receivedDate)}</td>
                  </>
                )}
                {isKaryasan && (
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        title="रजिस्टरमध्ये उघडा"
                        onClick={() => openInKaryasan(r.letterId || r.id)}
                      >
                        <OpenInNew fontSize="small" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {!filtered.length && (
              <tr>
                <td colSpan={isKaryasan ? (isReminders ? 7 : 6) : (isReminders ? 6 : 5)}>
                  {loading ? 'माहिती लोड होत आहे…' : 'नोंदी उपलब्ध नाहीत.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="panel-foot">
        टीप: अंतिम अहवाल सर्व पृष्ठांवर पुनरावृत्ती होणारे शीर्षक, पृष्ठ क्रमांक आणि print-safe margins वापरून तयार केला जाईल.
      </div>
    </section>
  );
}
