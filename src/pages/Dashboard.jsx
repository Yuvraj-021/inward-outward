import { Fragment, useEffect, useRef, useState } from 'react';
import {
  MoveToInbox,
  Send,
  HourglassBottom,
  TaskAlt,
  ArrowForward,
  TrendingUp,
  NotificationsActive,
  ExpandLess,
  ExpandMore,
} from '@mui/icons-material';
import { correspondenceApi } from '../services/api';
import { formatMarathiDate, toMarathiDigits } from '../utils/marathi';

const EMPTY_DASHBOARD = {
  totalInward: 0,
  totalOutward: 0,
  pending: 0,
  completed: 0,
  remindersDue: 0,
  byKaryasan: [],
};

function belongsToKaryasan(letterKaryasan, selectedKaryasan) {
  if (!letterKaryasan || !selectedKaryasan) return false;
  return (
    letterKaryasan === selectedKaryasan ||
    letterKaryasan.startsWith(`${selectedKaryasan} (`) ||
    letterKaryasan.startsWith(`${selectedKaryasan} /`)
  );
}

export default function Dashboard({ user, onRemindersChange }) {
  const [data, setData] = useState(EMPTY_DASHBOARD);
  const [selectedKaryasan, setSelectedKaryasan] = useState('');
  const [karyasanLetters, setKaryasanLetters] = useState([]);
  const [lettersLoading, setLettersLoading] = useState(false);
  const [lettersError, setLettersError] = useState('');
  const lettersRequestId = useRef(0);
  const isKaryasan = user?.role === 'KARYASAN';
  const karyasanLabel = user?.subKaryasan || user?.karyasan;

  useEffect(() => {
    correspondenceApi
      .dashboard()
      .then((res) => {
        setData(res || EMPTY_DASHBOARD);
        onRemindersChange?.();
      })
      .catch(() => {});
  }, [user, onRemindersChange]);

  useEffect(() => () => {
    lettersRequestId.current += 1;
  }, []);

  const navigate = (target) => {
    window.dispatchEvent(new CustomEvent('navigate', { detail: target }));
  };

  async function toggleKaryasanLetters(karyasan) {
    const requestId = ++lettersRequestId.current;
    if (selectedKaryasan === karyasan) {
      setSelectedKaryasan('');
      setKaryasanLetters([]);
      setLettersError('');
      setLettersLoading(false);
      return;
    }

    setSelectedKaryasan(karyasan);
    setKaryasanLetters([]);
    setLettersError('');
    setLettersLoading(true);
    try {
      const letters = await correspondenceApi.list('INWARD');
      if (!Array.isArray(letters)) {
        throw new Error('पत्रांची माहिती अपेक्षित स्वरूपात मिळाली नाही.');
      }
      if (requestId === lettersRequestId.current) {
        setKaryasanLetters(
          letters.filter((letter) =>
            belongsToKaryasan(letter.karyasan, karyasan),
          ),
        );
      }
    } catch (error) {
      if (requestId === lettersRequestId.current) {
        setLettersError(error.message || 'पत्रांची माहिती लोड करता आली नाही.');
      }
    } finally {
      if (requestId === lettersRequestId.current) {
        setLettersLoading(false);
      }
    }
  }

  function closeKaryasanLetters() {
    lettersRequestId.current += 1;
    setSelectedKaryasan('');
    setKaryasanLetters([]);
    setLettersError('');
    setLettersLoading(false);
  }

  const completedCount = (data.byKaryasan || []).reduce(
    (total, row) => total + (row.approved || 0) + (row.other || 0),
    0,
  );

  return (
    <>
      {data.remindersDue > 0 && (
        <div className="reminder-alert-banner" role="alert">
          <NotificationsActive fontSize="small" />
          <span>
            तुमच्याकडे आज किंवा मुदत उलटलेली <b>{toMarathiDigits(data.remindersDue)}</b> स्मरणपत्रे आहेत.
          </span>
          <button type="button" className="btn secondary" onClick={() => navigate('reminders')}>
            स्मरणपत्रे पहा
          </button>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon red"><MoveToInbox /></div>
          <div>
            <span>{isKaryasan ? 'एकूण प्राप्त पत्रे' : 'एकूण आवक पत्रे'}</span>
            <strong>{toMarathiDigits(data.totalInward || 0)}</strong>
            <small>{isKaryasan ? toMarathiDigits(karyasanLabel) : 'नोंदणीकृत पत्रे'}</small>
          </div>
        </div>
        {isKaryasan ? (
          <div className="stat-card">
            <div className="stat-icon dark"><NotificationsActive /></div>
            <div>
              <span>आजची स्मरणपत्रे</span>
              <strong>{toMarathiDigits(data.remindersDue || 0)}</strong>
              <small>लक्ष देणे आवश्यक</small>
            </div>
          </div>
        ) : (
          <div className="stat-card">
            <div className="stat-icon dark"><Send /></div>
            <div>
              <span>एकूण जावक पत्रे</span>
              <strong>{toMarathiDigits(data.totalOutward || 0)}</strong>
              <small>पाठविलेली पत्रे</small>
            </div>
          </div>
        )}
        <div className="stat-card">
          <div className="stat-icon amber"><HourglassBottom /></div>
          <div>
            <span>प्रलंबित पत्रे</span>
            <strong>{toMarathiDigits(data.pending || 0)}</strong>
            <small>कार्यवाही आवश्यक</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><TaskAlt /></div>
          <div>
            <span>निकाली पत्रे</span>
            <strong>{toMarathiDigits(completedCount)}</strong>
            <small>कार्यवाही पूर्ण</small>
          </div>
        </div>
      </div>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{isKaryasan ? (user?.subKaryasan ? `${toMarathiDigits(karyasanLabel)} आढावा` : 'उप-कार्यासननिहाय आढावा') : 'कार्यासननिहाय प्रगती'}</h2>
              <p>
                {isKaryasan
                  ? (user?.subKaryasan
                    ? `${toMarathiDigits(karyasanLabel)} कडील पत्रांचा सारांश`
                    : `${toMarathiDigits(karyasanLabel)} अंतर्गत सर्व उप-कार्यासनांचा सारांश`)
                  : 'प्रत्येक कार्यासनाकडे असलेल्या पत्रांचा आढावा'}
              </p>
            </div>
            <span className="tag">सद्यस्थिती</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{isKaryasan ? 'उप-कार्यासन' : 'कार्यासन'}</th>
                  <th>एकूण</th>
                  <th>प्रलंबित</th>
                  <th>निकाली</th>
                  <th>प्रगती</th>
                </tr>
              </thead>
              <tbody>
                {(data.byKaryasan || []).map((r) => {
                  const closed = (r.approved || 0) + (r.other || 0);
                  const total = r.total ?? (r.pending || 0) + closed;
                  const pct = total > 0 ? Math.round((closed / total) * 100) : 0;
                  const isSelected = selectedKaryasan === r.name;
                  return (
                    <Fragment key={r.name}>
                      <tr>
                        <td>
                          <button
                            type="button"
                            className="dashboard-karyasan-trigger"
                            aria-expanded={isSelected}
                            onClick={() => toggleKaryasanLetters(r.name)}
                          >
                            <b>{toMarathiDigits(r.name)}</b>
                            {isSelected ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
                          </button>
                        </td>
                        <td>{toMarathiDigits(total)}</td>
                        <td><span className="number-badge amber-text">{toMarathiDigits(r.pending || 0)}</span></td>
                        <td><span className="number-badge green-text">{toMarathiDigits(closed)}</span></td>
                        <td>
                          <div className="progress">
                            <i style={{ width: `${pct}%` }} />
                          </div>
                        </td>
                      </tr>
                      {isSelected && (
                        <tr className="dashboard-karyasan-expanded-row">
                          <td colSpan="5">
                            <div className="dashboard-karyasan-details">
                              <div className="dashboard-karyasan-details-header">
                                <div>
                                  <h3>{toMarathiDigits(selectedKaryasan)} — पत्रे</h3>
                                  <p>प्रत्येक पत्र कोणत्या उप-कार्यासनाकडे आहे ते येथे दिसेल.</p>
                                </div>
                                <button type="button" className="btn secondary" onClick={closeKaryasanLetters}>
                                  बंद करा
                                </button>
                              </div>
                              {lettersError ? (
                                <div className="dashboard-karyasan-empty error">{lettersError}</div>
                              ) : lettersLoading ? (
                                <div className="dashboard-karyasan-empty">पत्रांची माहिती लोड होत आहे…</div>
                              ) : (
                                <>
                                  <div className="dashboard-karyasan-letter-row header">
                                    <b>आवक क्रमांक</b>
                                    <b>उप-कार्यासन</b>
                                    <b>पत्र क्रमांक</b>
                                    <b>विषय</b>
                                    <b>आवक दिनांक</b>
                                    <b>स्थिती</b>
                                  </div>
                                  {karyasanLetters.map((letter) => (
                                    <div className="dashboard-karyasan-letter-row" key={letter.id}>
                                      <b>{toMarathiDigits(letter.serialNumber)}</b>
                                      <span>{toMarathiDigits(letter.karyasan)}</span>
                                      <span>{toMarathiDigits(letter.letterNumber)}</span>
                                      <span className="dashboard-karyasan-subject">{letter.subject}</span>
                                      <span>{formatMarathiDate(letter.receivedDate)}</span>
                                      <span>
                                        <span className={`status ${letter.status === 'PENDING' ? 'pending' : 'done'}`}>
                                          {letter.status === 'PENDING' ? 'प्रलंबित' : 'निकाली'}
                                        </span>
                                      </span>
                                    </div>
                                  ))}
                                  {!karyasanLetters.length && (
                                    <div className="dashboard-karyasan-empty">
                                      या कार्यासनासाठी पत्रे उपलब्ध नाहीत.
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
                {!(data.byKaryasan || []).length && (
                  <tr>
                    <td colSpan="5">अद्याप कोणतीही पत्रे उपलब्ध नाहीत.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="panel-foot">ही आकडेवारी थेट डेटाबेसवरील सद्यस्थितीवर आधारित आहे.</div>
        </section>

        <section className="panel quick-panel">
          <div className="panel-head">
            <div>
              <h2>जलद कृती</h2>
              <p>नेहमी वापरली जाणारी कामे</p>
            </div>
          </div>

          {user?.role === 'INWARD' && (
            <button className="quick-action" onClick={() => navigate('inward')}>
              <div className="quick-icon"><MoveToInbox /></div>
              <span><b>नवीन आवक नोंदवा</b><small>नवीन पत्राची नोंदणी करा</small></span>
              <ArrowForward />
            </button>
          )}
          {user?.role === 'OUTWARD' && (
            <button className="quick-action" onClick={() => navigate('outward')}>
              <div className="quick-icon"><Send /></div>
              <span><b>नवीन जावक नोंदवा</b><small>पाठविलेल्या पत्राची नोंदणी करा</small></span>
              <ArrowForward />
            </button>
          )}
          {isKaryasan && (
            <button className="quick-action" onClick={() => navigate('karyasan')}>
              <div className="quick-icon"><TrendingUp /></div>
              <span><b>कार्यासन रजिस्टर उघडा</b><small>प्राप्त पत्रांवर कार्यवाही व स्मरणपत्र नोंदवा</small></span>
              <ArrowForward />
            </button>
          )}
          <button className="quick-action" onClick={() => navigate('reminders')}>
            <div className="quick-icon"><NotificationsActive /></div>
            <span><b>स्मरणपत्रे पहा</b><small>आजची व आगामी स्मरणपत्रे तपासा</small></span>
            <ArrowForward />
          </button>
          <button className="quick-action" onClick={() => navigate('reports')}>
            <div className="quick-icon"><TaskAlt /></div>
            <span><b>शिल्लक पत्र अहवाल</b><small>सर्व पत्रांची सद्यस्थिती पहा</small></span>
            <ArrowForward />
          </button>
        </section>
      </div>

      <div className="notice">
        <b>महत्त्वाची सूचना</b>
        <span>प्रत्येक पत्राची नोंद सेव्ह करण्यापूर्वी क्रमांक, दिनांक आणि विषय तपासा. नोंद सेव्ह झाल्यानंतर बदलांचा इतिहास जतन केला जाईल.</span>
      </div>
    </>
  );
}
