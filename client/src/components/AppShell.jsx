import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import Header from './Header.jsx';
import SettingsModal from './SettingsModal.jsx';
import ChangePasswordForm from './ChangePasswordForm.jsx';
import Modal from './Modal.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AppShell() {
  const { user } = useAuth();
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="min-h-screen">
      <Header onOpenSettings={() => setShowSettings(true)} />
      <Outlet />
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {/* Non-dismissable until the temporary password has been replaced. */}
      {user.passwordResetRequired && (
        <Modal title="Choose a new password" icon={KeyRound} locked>
          <ChangePasswordForm forced submitLabel="Set New Password" />
        </Modal>
      )}
    </div>
  );
}
