import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Search,
  History,
  Close,
  Save,
  ChevronLeft,
  ChevronRight,
  NotificationsActive,
  OpenInNew,
} from '@mui/icons-material';
import { correspondenceApi } from '../services/api';
import IndicInput from '../components/IndicInput';
import departmentLogo from '../../logo.jpg';
import { setSelectedLetterId } from '../features/uiSlice';
import { formatMarathiDate, getTodayLocalDate, toMarathiDigits } from '../utils/marathi';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'प्रलंबित' },
  { value: 'APPROVED', label: 'निकाली' },
  { value: 'REJECTED', label: 'नामंजूर' },
  { value: 'RETURNED', label: 'परत पाठविले' },
];

const STATUS_LABEL = {
  PENDING: 'प्रलंबित',
  APPROVED: 'निकाली',
  REJECTED: 'नामंजूर',
  RETURNED: 'परत पाठविले',
  DISPATCHED: 'जावक पूर्ण',
};

function makeEmptyAction(status = 'PENDING') {
  return {
    actionDate: getTodayLocalDate(),
    decision: status || 'PENDING',
    remarks: '',
    reminderEnabled: false,
    reminderDate: '',
  };
}

export default function Karyasan({ user, onRemindersChange }) {
  const dispatch = useDispatch();
  const requestedLetterId = useSelector((s) => s.ui.selectedLetterId);

  const [rows, setRows] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [subFilter, setSubFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageKind, setMessageKind] = useState('info');

  const [activeIndex, setActiveIndex] = useState(-1);
  const [actionForm, setActionForm] = useState(() => makeEmptyAction());
  const [saving, setSaving] = useState(false);

  const [historyRow, setHistoryRow] = useState(null);
  const [history, setHistory] = useState([]);
  const [access, setAccess] = useState([]);

  const showStatus = useCallback((text, kind = 'info') => {
    setMessage(text);
    setMessageKind(kind);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await correspondenceApi.list('INWARD');
      setRows(Array.isArray(data) ? data : []);
      setMessage('');
    } catch (err) {
      setRows([]);
      showStatus(`पत्रे लोड करता आली नाहीत: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [showStatus]);

  useEffect(() => {
    load();
  }, [load]);

  const subKaryasanOptions = useMemo(() => {
    return [...new Set(rows.map((r) => r.karyasan).filter(Boolean))];
  }, [rows]);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSub = subFilter === 'ALL' || row.karyasan === subFilter;
      const matchesStatus = statusFilter === 'ALL' || row.status === statusFilter;
      if (!matchesSub || !matchesStatus) return false;
      if (!q) return true;
      return [
        row.serialNumber,
        row.letterNumber,
        row.sender,
        row.letterType,
        row.karyasan,
        row.subject,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [rows, searchQuery, subFilter, statusFilter]);

  const selectedLetter = activeIndex >= 0 && activeIndex < visible.length ? visible[activeIndex] : null;

  const openLetterAt = useCallback(
    async (index, listOverride) => {
      const list = listOverride || visible;
      if (index < 0 || index >= list.length) return;
      const row = list[index];
      setActiveIndex(index);
      setActionForm(makeEmptyAction(row.status));
      setMessage('');
      try {
        const savedAction = await correspondenceApi.getKaryasanAction(row.id);
        setActionForm({
          actionDate: savedAction?.actionDate || getTodayLocalDate(),
          decision: savedAction?.decision || row.status || 'PENDING',
          remarks: savedAction?.remarks || '',
          reminderEnabled: Boolean(savedAction?.reminderEnabled),
          reminderDate: savedAction?.reminderDate || '',
        });
      } catch {
        setActionForm(makeEmptyAction(row.status));
      }
    },
    [visible],
  );

  // If navigated from Reminders / Dashboard with a specific letterId, open it directly.
  useEffect(() => {
    if (!requestedLetterId || !rows.length) return;
    const idx = visible.findIndex((r) => r.id === requestedLetterId);
    if (idx >= 0) {
      openLetterAt(idx, visible);
    }
    dispatch(setSelectedLetterId(null));
  }, [requestedLetterId, rows.length, visible, openLetterAt, dispatch]);

  async function handleSaveAction(event) {
    event.preventDefault();
    if (!selectedLetter) return;
    if (actionForm.decision === 'PENDING' && actionForm.reminderEnabled && !actionForm.reminderDate) {
      showStatus('स्मरणपत्रासाठी दिनांक निवडा.', 'error');
      return;
    }
    setSaving(true);
    try {
      await correspondenceApi.saveKaryasanAction(selectedLetter.id, {
        actionDate: actionForm.actionDate || getTodayLocalDate(),
        decision: actionForm.decision,
        remarks: actionForm.remarks,
        reminderEnabled: actionForm.decision === 'PENDING' && actionForm.reminderEnabled,
        reminderDate:
          actionForm.decision === 'PENDING' && actionForm.reminderEnabled
            ? actionForm.reminderDate
            : null,
      });
      setRows((prev) =>
        prev.map((row) =>
          row.id === selectedLetter.id ? { ...row, status: actionForm.decision } : row,
        ),
      );
      showStatus(`कार्यवाही यशस्वीरीत्या जतन केली: आवक क्र. ${toMarathiDigits(selectedLetter.serialNumber)}`, 'success');
      onRemindersChange?.();
    } catch (err) {
      showStatus(`कार्यवाही जतन झाली नाही: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function showHistory(row) {
    setHistoryRow(row);
    try {
      const [h, a] = await Promise.all([
        correspondenceApi.history(row.id),
        correspondenceApi.accessHistory(row.id),
      ]);
      setHistory(h);
      setAccess(a);
    } catch {
      setHistory([]);
      setAccess([]);
    }
  }

  return (
    <>
      {selectedLetter ? (
        <section className="panel karyasan-register-panel">
          <div className="karyasan-reg-banner">
            <img src={departmentLogo} alt={user?.officeName || 'महाराष्ट्र शासन'} className="karyasan-reg-logo" />
            <div>
              <div className="karyasan-reg-org">
                {user?.officeName || 'आदिवासी विकास आयुक्तालय, महाराष्ट्र राज्य'}, {user?.regionName || 'नाशिक'} · वर्ष {toMarathiDigits(user?.activeYear || 2026)}
              </div>
              <h2>{user?.karyasan || selectedLetter.karyasan} रजिस्टर</h2>
            </div>
            <span className="tag">
              पत्र {toMarathiDigits(activeIndex + 1)} / {toMarathiDigits(visible.length)}
            </span>
          </div>

          <form onSubmit={handleSaveAction}>
            <div className="form-grid">
              <label>
                आवक क्रमांक
                <input
                  type="text"
                  readOnly
                  className="readonly-field"
                  value={toMarathiDigits(selectedLetter.serialNumber)}
                />
              </label>
              <label>
                आवक दिनांक
                <input
                  type="text"
                  readOnly
                  className="readonly-field"
                  value={formatMarathiDate(selectedLetter.receivedDate)}
                />
              </label>
              <label>
                आलेले पत्र क्रमांक
                <input
                  type="text"
                  readOnly
                  className="readonly-field"
                  value={toMarathiDigits(selectedLetter.letterNumber)}
                />
              </label>
              <label>
                आलेले पत्र दिनांक
                <input
                  type="text"
                  readOnly
                  className="readonly-field"
                  value={formatMarathiDate(selectedLetter.letterDate)}
                />
              </label>
              <label>
                पत्र कोणाकडून आले
                <input
                  type="text"
                  readOnly
                  className="readonly-field"
                  value={selectedLetter.sender || ''}
                />
              </label>
              <label>
                पत्र कोणास दिले
                <input
                  type="text"
                  readOnly
                  className="readonly-field"
                  value={selectedLetter.karyasan || ''}
                />
              </label>
              <label>
                पत्राचा प्रकार
                <input
                  type="text"
                  readOnly
                  className="readonly-field"
                  value={selectedLetter.letterType || ''}
                />
              </label>
              <div />
              <label className="full">
                विषय
                <textarea
                  readOnly
                  rows="3"
                  className="readonly-field subject-textarea"
                  value={selectedLetter.subject || ''}
                />
              </label>
            </div>

            <div className="karyasan-action-divider">
              <span>कार्यासन कार्यवाही</span>
            </div>

            <div className="form-grid">
              <label>
                कार्यवाही दिनांक <em>*</em>
                <input
                  type="date"
                  value={actionForm.actionDate}
                  onChange={(e) => setActionForm((cur) => ({ ...cur, actionDate: e.target.value }))}
                  required
                />
                {actionForm.actionDate && (
                  <small className="marathi-date-hint">
                    दिनांक: {formatMarathiDate(actionForm.actionDate)}
                  </small>
                )}
              </label>

              <label>
                कार्यवाही <em>*</em>
                <select
                  value={actionForm.decision}
                  onChange={(e) => {
                    const nextDecision = e.target.value;
                    setActionForm((cur) => ({
                      ...cur,
                      decision: nextDecision,
                      ...(nextDecision !== 'PENDING'
                        ? { reminderEnabled: false, reminderDate: '' }
                        : {}),
                    }));
                  }}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="full">
                शेरा
                <IndicInput
                  multiline
                  rows="3"
                  className="subject-textarea"
                  value={actionForm.remarks}
                  onChange={(e) => setActionForm((cur) => ({ ...cur, remarks: e.target.value }))}
                  maxLength="2000"
                  placeholder="कार्यवाहीचा शेरा लिहा"
                />
              </label>
            </div>

            {actionForm.decision === 'PENDING' && (
              <div className="reminder-box">
                <label className="reminder-checkbox">
                  <input
                    type="checkbox"
                    checked={actionForm.reminderEnabled}
                    onChange={(e) =>
                      setActionForm((cur) => ({
                        ...cur,
                        reminderEnabled: e.target.checked,
                        reminderDate: e.target.checked ? cur.reminderDate || getTodayLocalDate() : '',
                      }))
                    }
                  />
                  <NotificationsActive fontSize="small" />
                  <span>Reminder (स्मरणपत्र लावा)</span>
                </label>

                {actionForm.reminderEnabled && (
                  <div className="reminder-date-wrap">
                    <input
                      type="date"
                      value={actionForm.reminderDate}
                      onChange={(e) =>
                        setActionForm((cur) => ({ ...cur, reminderDate: e.target.value }))
                      }
                      required
                    />
                    {actionForm.reminderDate && (
                      <small className="marathi-date-hint">
                        स्मरणपत्र दिनांक: {formatMarathiDate(actionForm.reminderDate)}
                      </small>
                    )}
                  </div>
                )}
              </div>
            )}

            {message && (
              <div className={`form-message ${messageKind}`} role="status">
                {message}
              </div>
            )}

            <div className="karyasan-form-footer">
              <div className="karyasan-nav-btns">
                <button
                  type="button"
                  className="btn secondary"
                  disabled={activeIndex <= 0}
                  onClick={() => openLetterAt(activeIndex - 1)}
                >
                  <ChevronLeft fontSize="small" /> मागील
                </button>
                <button
                  type="button"
                  className="btn secondary"
                  disabled={activeIndex >= visible.length - 1}
                  onClick={() => openLetterAt(activeIndex + 1)}
                >
                  पुढील <ChevronRight fontSize="small" />
                </button>
              </div>
              <div className="karyasan-save-btns">
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => showHistory(selectedLetter)}
                >
                  <History fontSize="small" /> इतिहास
                </button>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => {
                    setActiveIndex(-1);
                    setMessage('');
                  }}
                >
                  <Close fontSize="small" /> बंद करा
                </button>
                <button type="submit" className="btn primary" disabled={saving}>
                  <Save fontSize="small" /> {saving ? 'जतन होत आहे…' : 'जतन करा'}
                </button>
              </div>
            </div>
          </form>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{user?.karyasan || 'कार्यासन'} कडे प्राप्त पत्रे</h2>
              <p>कोणत्याही पत्रावर क्लिक करून रजिस्टर फॉर्म उघडा आणि कार्यवाही व स्मरणपत्र नोंदवा.</p>
            </div>
            <div className="karyasan-filter-row">
              <select
                className="compact-select"
                value={subFilter}
                onChange={(e) => setSubFilter(e.target.value)}
              >
                <option value="ALL">सर्व उप-कार्यासने</option>
                {subKaryasanOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <select
                className="compact-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">सर्व स्थिती</option>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="toolbar">
            <div className="searchbox searchbox-wide">
              <Search fontSize="small" />
              <input
                placeholder="आवक क्रमांक, आलेले पत्र क्रमांक, विषय किंवा उप-कार्यासन शोधा"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <span className="tag">एकूण {toMarathiDigits(visible.length)} पत्रे</span>
          </div>

          {message && (
            <div className={`form-message ${messageKind}`} role="status">
              {message}
            </div>
          )}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>आवक क्रमांक</th>
                  <th>आवक दिनांक</th>
                  <th>आलेले पत्र क्र.</th>
                  <th>पत्र कोणाकडून आले</th>
                  <th>उप-कार्यासन</th>
                  <th>विषय</th>
                  <th>स्थिती</th>
                  <th>कृती</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r, idx) => (
                  <tr
                    key={r.id}
                    className="clickable-row"
                    onClick={() => openLetterAt(idx)}
                  >
                    <td><b>{toMarathiDigits(r.serialNumber)}</b></td>
                    <td>{formatMarathiDate(r.receivedDate)}</td>
                    <td>{toMarathiDigits(r.letterNumber)}</td>
                    <td>{r.sender}</td>
                    <td>{r.karyasan}</td>
                    <td className="subject-cell">{r.subject}</td>
                    <td>
                      <span
                        className={`status ${
                          r.status === 'APPROVED'
                            ? 'done'
                            : r.status === 'PENDING'
                              ? 'pending'
                              : 'progress-status'
                        }`}
                      >
                        {STATUS_LABEL[r.status] || r.status}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="row-actions">
                        <button
                          type="button"
                          title="रजिस्टर उघडा"
                          onClick={() => openLetterAt(idx)}
                        >
                          <OpenInNew fontSize="small" />
                        </button>
                        <button
                          type="button"
                          title="संपूर्ण इतिहास"
                          onClick={() => showHistory(r)}
                        >
                          <History fontSize="small" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!visible.length && (
                  <tr>
                    <td colSpan="8">
                      {loading ? 'माहिती लोड होत आहे…' : 'तुमच्या कार्यासनासाठी नोंदी उपलब्ध नाहीत.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {historyRow && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setHistoryRow(null)}
        >
          <section
            className="history-modal"
            role="dialog"
            aria-modal="true"
            aria-label="पत्राचा इतिहास"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panel-head">
              <div>
                <h2>पत्राचा संपूर्ण इतिहास</h2>
                <p>
                  {toMarathiDigits(historyRow.serialNumber)} · {historyRow.subject}
                </p>
              </div>
              <button
                className="icon-btn"
                onClick={() => setHistoryRow(null)}
                aria-label="बंद करा"
              >
                <Close />
              </button>
            </div>
            <h3>कार्यासन प्रवेश</h3>
            <div className="history-list">
              {access.map((a) => (
                <div className="history-item" key={a.id}>
                  <b>{a.karyasan}</b>
                  <span
                    className={`status ${
                      a.accessLevel === 'ACTIVE' ? 'done' : 'progress-status'
                    }`}
                  >
                    {a.accessLevel === 'ACTIVE' ? 'सक्रिय' : 'फक्त वाचन'}
                  </span>
                  <small>{a.grantedAt?.replace('T', ' ')}</small>
                </div>
              ))}
            </div>
            <h3>कार्यवाही नोंद</h3>
            <div className="history-list">
              {history.map((h) => (
                <div className="history-item" key={h.id}>
                  <b>{h.eventType}</b>
                  <small>
                    {h.fromKaryasan || '—'} → {h.toKaryasan || '—'}
                  </small>
                  <span>{h.remarks || h.decision || 'नोंद'}</span>
                  <small>
                    {h.createdAt?.replace('T', ' ')} · {h.actor}
                  </small>
                </div>
              ))}
              {!history.length && <p>इतिहास उपलब्ध नाही.</p>}
            </div>
            <div className="form-actions">
              <button className="btn secondary" onClick={() => setHistoryRow(null)}>
                बंद करा
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
