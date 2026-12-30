import { useDispatch, useSelector } from 'react-redux';
import { setActive } from '../features/uiSlice';
import {
  Dashboard,
  MoveToInbox,
  Send,
  AccountTree,
  PendingActions,
  NotificationsActive,
  Assessment,
  Settings,
  Logout,
  AdminPanelSettings,
} from '@mui/icons-material';
import departmentLogo from '../../logo.jpg';
import { toMarathiDigits } from '../utils/marathi';

const ALL_ITEMS = [
  ['dashboard', 'आढावा', Dashboard, ['SUPER_ADMIN', 'INWARD', 'OUTWARD', 'KARYASAN']],
  ['admin', 'सुपर अॅडमिन पॅनेल', AdminPanelSettings, ['SUPER_ADMIN']],
  ['inward', 'आवक नोंदवही', MoveToInbox, ['SUPER_ADMIN', 'INWARD']],
  ['outward', 'जावक नोंदवही', Send, ['SUPER_ADMIN', 'OUTWARD']],
  ['karyasan', 'कार्यासन रजिस्टर', AccountTree, ['SUPER_ADMIN', 'KARYASAN']],
  ['pending', 'प्रलंबित यादी', PendingActions, ['SUPER_ADMIN', 'INWARD', 'OUTWARD', 'KARYASAN']],
  ['reminders', 'स्मरणपत्र यादी', NotificationsActive, ['SUPER_ADMIN', 'INWARD', 'OUTWARD', 'KARYASAN']],
  ['reports', 'अहवाल', Assessment, ['SUPER_ADMIN', 'INWARD', 'OUTWARD', 'KARYASAN']],
];

export default function Sidebar({ user, onLogout, remindersDueCount = 0 }) {
  const active = useSelector((s) => s.ui.active);
  const dispatch = useDispatch();
  const visibleItems = ALL_ITEMS.filter(([, , , roles]) => roles.includes(user?.role));
  const initial = user?.displayName ? user.displayName.charAt(0) : 'अ';
  const roleLabel =
    user?.role === 'SUPER_ADMIN'
      ? 'सुपर अॅडमिन'
      : user?.role === 'INWARD'
        ? 'आवक विभाग'
        : user?.role === 'OUTWARD'
          ? 'जावक विभाग'
          : 'कार्यासन प्रमुख';

  return (
    <aside className="sidebar">
      <div className="brand">
        <img className="brand-logo" src={departmentLogo} alt={user?.officeName || 'विभाग लोगो'} />
        <div>
          <b>{user?.officeName || 'आदिवासी विकास विभाग'}</b>
          <small>
            {user?.regionName || 'नाशिक'} · वर्ष {toMarathiDigits(user?.activeYear || 2027)}
          </small>
        </div>
      </div>

      <div className="nav-label">मुख्य मेनू</div>
      {visibleItems.map(([id, label, Icon]) => (
        <button
          key={id}
          title={label}
          aria-label={label}
          className={`nav-item ${active === id ? 'selected' : ''}`}
          onClick={() => dispatch(setActive(id))}
        >
          <Icon fontSize="small" />
          <span className="nav-text">{label}</span>
          {id === 'reminders' && remindersDueCount > 0 && (
            <span className="nav-badge">{toMarathiDigits(remindersDueCount)}</span>
          )}
        </button>
      ))}

      <div className="sidebar-bottom">
        <div className="user-chip">
          <div className="avatar">{initial}</div>
          <div>
            <b>{toMarathiDigits(user?.displayName || 'कार्यालय वापरकर्ता')}</b>
            <small>{roleLabel}</small>
          </div>
        </div>
        <button
          className={`nav-item ${active === 'settings' ? 'selected' : ''}`}
          title="सेटिंग्ज"
          aria-label="सेटिंग्ज"
          onClick={() => dispatch(setActive('settings'))}
        >
          <Settings fontSize="small" />
          <span>सेटिंग्ज</span>
        </button>
        <button
          className="nav-item logout-item"
          title="लॉगआउट"
          aria-label="लॉगआउट"
          onClick={onLogout}
        >
          <Logout fontSize="small" />
          <span>लॉगआउट</span>
        </button>
      </div>
    </aside>
  );
}
