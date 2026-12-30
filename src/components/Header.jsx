import { NotificationsNone, Search } from '@mui/icons-material';
import { useDispatch } from 'react-redux';
import { setActive } from '../features/uiSlice';
import { toMarathiDigits } from '../utils/marathi';

export default function Header({ user, remindersDueCount = 0 }) {
  const dispatch = useDispatch();
  const initial = user?.displayName ? user.displayName.charAt(0) : 'अ';

  return (
    <header className="topbar">
      <div className="crumb">
        <span>{user?.officeName || 'महाराष्ट्र शासन'}</span>
        <b>/</b>
        <span>{user?.regionName || 'नाशिक'}</span>
        <b>/</b>
        <strong>वर्ष {toMarathiDigits(user?.activeYear || 2027)}</strong>
      </div>
      <div className="top-actions">
        <div className="searchbox">
          <Search fontSize="small" />
          <input placeholder="पत्र क्रमांक / विषय शोधा" />
        </div>
        <button
          className="icon-btn notif-btn"
          aria-label="स्मरणपत्र सूचना"
          title="स्मरणपत्रे पहा"
          onClick={() => dispatch(setActive('reminders'))}
        >
          <NotificationsNone />
          {remindersDueCount > 0 && (
            <span className="notif-dot">{toMarathiDigits(remindersDueCount)}</span>
          )}
        </button>
        <div className="avatar red" title={toMarathiDigits(user?.displayName || '')}>
          {initial}
        </div>
      </div>
    </header>
  );
}
