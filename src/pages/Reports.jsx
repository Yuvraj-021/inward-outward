import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Search, Print, Download, OpenInNew } from '@mui/icons-material';
import { correspondenceApi } from '../services/api';
import { setActive, setSelectedLetterId } from '../features/uiSlice';
import { formatMarathiDate, toMarathiDigits } from '../utils/marathi';

const STATUS_LABEL = {
  PENDING: 'प्रलंबित',
  APPROVED: 'निकाली',
  REJECTED: 'नामंजूर',
  RETURNED: 'परत पाठविले',
  DISPATCHED: 'जावक पूर्ण',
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
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [karyasanFilter, setKaryasanFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(mode === 'pending' ? 'PENDING' : 'ALL');

  const isReminders = mode === 'reminders';
  const isKaryasan = user?.role === 'KARYASAN';

  useEffect(() => {
    setStatusFilter(mode === 'pending' ? 'PENDING' : 'ALL');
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
    const query = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (karyasanFilter !== 'ALL' && r.karyasan !== karyasanFilter) return false;
      if (!isReminders && statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      const dateValue = isReminders ? r.reminderDate : r.receivedDate;
      if (fromDate && dateValue && dateValue < fromDate) return false;
      if (toDate && dateValue && dateValue > toDate) return false;
      if (!query) return true;
      return [r.serialNumber, r.letterNumber, r.subject, r.karyasan, r.sender, r.remarks]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [rows, q, fromDate, toDate, karyasanFilter, statusFilter, isReminders]);

  function openInKaryasan(letterId) {
    dispatch(setSelectedLetterId(letterId));
    dispatch(setActive('karyasan'));
  }

  const title =
    mode === 'pending'
      ? 'प्रलंबित पत्रांची यादी'
      : mode === 'reminders'
        ? 'स्मरणपत्र यादी'
        : 'शिल्लक प्रस्ताव अहवाल';

  return (
    <section className="panel report-panel">
      <div className="print-official-header print-only">
        <h2>{user?.officeName || 'आदिवासी विकास आयुक्तालय, महाराष्ट्र राज्य'}</h2>
        <p>
          {user?.regionName || 'नाशिक'} · वर्ष {toMarathiDigits(user?.activeYear || 2026)} · {title}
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
          दिनांकापासून
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </label>
        <label>
          दिनांकापर्यंत
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </label>
        <label>
          कार्यासन
          <select value={karyasanFilter} onChange={(e) => setKaryasanFilter(e.target.value)}>
            <option value="ALL">सर्व कार्यासने</option>
            {karyasanOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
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
              <option value="REJECTED">नामंजूर</option>
              <option value="RETURNED">परत पाठविले</option>
              <option value="DISPATCHED">जावक पूर्ण</option>
            </select>
          </label>
        )}
      </div>

      <div className="toolbar">
        <div className="searchbox searchbox-wide">
          <Search fontSize="small" />
          <input
            placeholder="पत्र क्रमांक / विषय / कार्यासन शोधा"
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
              <th>{user?.role === 'OUTWARD' ? 'जावक क्रमांक' : 'आवक क्रमांक'}</th>
              <th>विषय</th>
              <th>सध्याचे कार्यासन</th>
              {isReminders ? (
                <>
                  <th>स्मरणपत्र दिनांक</th>
                  <th>तातडी</th>
                </>
              ) : (
                <>
                  <th>स्थिती</th>
                  <th>दिनांक</th>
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
                <td>{r.karyasan}</td>
                {isReminders ? (
                  <>
                    <td>{formatMarathiDate(r.reminderDate)}</td>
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
                          r.status === 'PENDING'
                            ? 'pending'
                            : r.status === 'APPROVED'
                              ? 'done'
                              : 'progress-status'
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
                <td colSpan={isKaryasan ? 6 : 5}>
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
