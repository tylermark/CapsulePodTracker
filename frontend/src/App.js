import React, { useState, useEffect } from 'react';
import { Factory, Wrench, FileText, BarChart3, Calendar as CalendarIcon, Bell, Settings as SettingsIcon, Moon, Sun, AlertTriangle } from 'lucide-react';
import QuickTaskInput from './components/QuickTaskInput';
import ProductionLines from './components/ProductionLines';
import OfflineTasks from './components/OfflineTasks';
import Settings from './components/Settings';
import UnifiedSettings from './components/UnifiedSettings';
import Dashboard from './components/Dashboard';
import Calendar from './components/Calendar';
import Notifications from './components/Notifications';
import Toast from './components/Toast';
import { useToast } from './hooks/useToast';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useTheme } from './contexts/ThemeContext';
import './App.css';

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [activeTab, setActiveTab] = useState('lines');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { toasts, hideToast, showSuccess, showError, showWarning, showInfo } = useToast();
  const { isOnline, wasOffline } = useOnlineStatus();
  const { theme, toggleTheme, colors } = useTheme();

  // Show toast when connection status changes
  useEffect(() => {
    if (!isOnline) {
      showWarning('You are offline. Some features may not work.');
    } else if (wasOffline) {
      showSuccess('Back online! Reconnected to server.');
    }
  }, [isOnline, wasOffline]);

  // Function to trigger refresh across all components
  const triggerRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };


  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: colors.mainBg }}>
      {/* Sidebar Navigation */}
      <div style={{
        width: '280px',
        background: colors.sidebarBg,
        padding: '30px 0',
        boxShadow: colors.sidebarShadow,
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        height: '100vh',
        overflowY: 'auto'
      }}>
        {/* Logo/Header */}
        <div style={{ padding: '0 24px', marginBottom: '40px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <h1 style={{
              margin: 0,
              fontSize: '24px',
              fontWeight: '700',
              color: colors.textPrimary,
              letterSpacing: '-0.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <Factory size={24} />
              Pod Tracker
            </h1>
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              style={{
                background: 'transparent',
                border: `1px solid ${colors.border}`,
                borderRadius: '8px',
                padding: '8px',
                cursor: 'pointer',
                fontSize: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s ease',
                width: '36px',
                height: '36px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = colors.cardBgHover;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
          <p style={{ 
            margin: 0, 
            fontSize: '13px', 
            color: colors.textTertiary,
            fontWeight: '400'
          }}>
            Production Management
          </p>
        </div>

        {/* Navigation Items */}
        <nav style={{ flex: 1 }}>
          {[
            { id: 'lines', icon: Factory, label: 'Production Lines', badge: null },
            { id: 'offline', icon: Wrench, label: 'Offline Tasks', badge: null },
            { id: 'input', icon: FileText, label: 'Task Input', badge: null },
            { id: 'dashboard', icon: BarChart3, label: 'Dashboard', badge: null },
            { id: 'calendar', icon: CalendarIcon, label: 'Calendar', badge: null },
            { id: 'notifications', icon: Bell, label: 'Alerts', badge: null },
            { id: 'settings', icon: SettingsIcon, label: 'Settings', badge: null }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                width: '100%',
                padding: '14px 24px',
                border: 'none',
                background: activeTab === tab.id ? colors.sidebarBgActive : 'transparent',
                color: activeTab === tab.id ? colors.sidebarTextActive : colors.sidebarText,
                cursor: 'pointer',
                fontWeight: activeTab === tab.id ? '600' : '500',
                fontSize: '15px',
                transition: 'all 0.2s ease',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                borderLeft: activeTab === tab.id ? `3px solid ${colors.sidebarBorderActive}` : '3px solid transparent',
                position: 'relative'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab.id) {
                  e.currentTarget.style.background = colors.cardBgHover;
                  e.currentTarget.style.color = colors.textSecondary;
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab.id) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = colors.sidebarText;
                }
              }}
            >
              <tab.icon size={20} />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Footer Info */}
        <div style={{ padding: '20px 24px', borderTop: `1px solid ${colors.sidebarBorder}` }}>
          <div style={{ fontSize: '12px', color: colors.textTertiary, marginBottom: '8px' }}>
            <div style={{ marginBottom: '4px' }}>5 Stations • 2 Lines</div>
            <div>27 Tasks per Pod</div>
          </div>
          {!isOnline && (
            <div style={{
              background: 'rgba(251, 191, 36, 0.15)',
              color: colors.warning,
              padding: '8px 12px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: '600',
              marginTop: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <AlertTriangle size={14} />
              <span>Offline Mode</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ marginLeft: '280px', flex: 1, padding: '30px 40px' }}>
        {/* Page Header */}
        <div style={{ marginBottom: '30px' }}>
          <h2 style={{
            margin: 0,
            fontSize: '28px',
            fontWeight: '700',
            color: colors.textPrimary,
            letterSpacing: '-0.5px',
            marginBottom: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            {activeTab === 'lines' && <><Factory size={28} /> Production Lines</>}
            {activeTab === 'offline' && <><Wrench size={28} /> Offline Tasks</>}
            {activeTab === 'input' && <><FileText size={28} /> Task Input</>}
            {activeTab === 'dashboard' && <><BarChart3 size={28} /> Dashboard</>}
            {activeTab === 'calendar' && <><CalendarIcon size={28} /> Calendar</>}
            {activeTab === 'notifications' && <><Bell size={28} /> Notifications & Alerts</>}
            {activeTab === 'settings' && <><SettingsIcon size={28} /> Settings</>}
          </h2>
          <p style={{ 
            margin: 0, 
            fontSize: '14px', 
            color: colors.textSecondary
          }}>
            {activeTab === 'lines' && 'Manage pods across production lines and stations'}
            {activeTab === 'offline' && 'Complete pre-production tasks before moving to production'}
            {activeTab === 'input' && 'Add and manage pod tasks'}
            {activeTab === 'dashboard' && 'Real-time analytics and insights'}
            {activeTab === 'calendar' && 'View schedules and timelines'}
            {activeTab === 'notifications' && 'Stay updated on important events'}
            {activeTab === 'settings' && 'Configure task templates and preferences'}
          </p>
        </div>

        {/* Content */}
        <div style={{ 
          background: colors.contentBg,
          borderRadius: '12px',
          boxShadow: colors.contentShadow,
          minHeight: 'calc(100vh - 200px)'
        }}>
          {activeTab === 'lines' && <ProductionLines refreshTrigger={refreshTrigger} />}
          
          {activeTab === 'offline' && <OfflineTasks refreshTrigger={refreshTrigger} onDataChange={triggerRefresh} />}
          
          {activeTab === 'input' && <QuickTaskInput refreshTrigger={refreshTrigger} onDataChange={triggerRefresh} />}
          
          {activeTab === 'dashboard' && <Dashboard />}
          
          {activeTab === 'calendar' && <Calendar />}
          
          {activeTab === 'notifications' && <Notifications />}
          
          {activeTab === 'settings' && <UnifiedSettings />}
        </div>

        {/* Toast Notifications */}
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            duration={toast.duration}
            onClose={() => hideToast(toast.id)}
          />
        ))}
      </div>
    </div>
  );
}

export default App;