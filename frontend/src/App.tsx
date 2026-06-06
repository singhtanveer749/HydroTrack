import React, { useState, useEffect } from 'react';
import { 
  Droplet, 
  Flame, 
  Award, 
  Moon, 
  Activity,
  LogOut, 
  Send, 
  Trash2, 
  User as UserIcon, 
  LayoutDashboard, 
  ClipboardList, 
  Trophy, 
  Bell, 
  Wifi, 
  WifiOff,
  UserCheck
} from 'lucide-react';
import { api } from './services/api.js';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'User' | 'Admin';
}

export default function App() {
  // Authentication State
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [user, setUser] = useState<UserProfile | null>(null);
  
  // Navigation
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Form State - Login/Register
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [authRole, setAuthRole] = useState<'User' | 'Admin'>('User');
  const [authName, setAuthName] = useState<string>('');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [authSuccess, setAuthSuccess] = useState<string>('');

  // Dashboard / User State
  const [stats, setStats] = useState({
    waterToday: 0,
    sleepToday: 0,
    exerciseToday: 0,
    streak: { currentStreak: 0, bestStreak: 0 }
  });
  const [habits, setHabits] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'warning' | 'error' } | null>(null);
  const [showReminders, setShowReminders] = useState<boolean>(false);
  const [dbNotifications, setDbNotifications] = useState<any[]>([]);

  // Log Entry Form State
  const [logType, setLogType] = useState<'water' | 'habit'>('water');
  const [waterGlasses, setWaterGlasses] = useState<number>(3);
  const [habitType, setHabitType] = useState<'sleep' | 'exercise'>('sleep');
  const [habitAmount, setHabitAmount] = useState<string>('7');
  const [logNotes, setLogNotes] = useState<string>('');
  const [logDate, setLogDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [logTime, setLogTime] = useState<string>(new Date().toTimeString().slice(0, 5));

  // Admin Panel State
  const [adminStats, setAdminStats] = useState({
    totalUsers: 0,
    activeChallenges: 0,
    notificationsSentToday: 0,
    engagementRate: 78
  });
  const [newChallengeTitle, setNewChallengeTitle] = useState<string>('');
  const [newChallengeDuration, setNewChallengeDuration] = useState<number>(7);
  const [pushMessage, setPushMessage] = useState<string>('');
  
  // System Connection State
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // Load profile when token changes
  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      fetchProfile();
    } else {
      localStorage.removeItem('token');
      setUser(null);
    }
  }, [token]);

  // Network offline/online triggers
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showBanner('System is back online. Synchronizing local data...', 'success');
    };
    const handleOffline = () => {
      setIsOnline(false);
      showBanner('System went offline. Habit logging will cache locally.', 'warning');
    };
    const handleSyncComplete = (e: any) => {
      showBanner(`Offline Sync complete! Synchronized ${e.detail} logs.`, 'success');
      loadUserData();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('offline-sync-completed', handleSyncComplete);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('offline-sync-completed', handleSyncComplete);
    };
  }, []);

  // Fetch initial profile
  const fetchProfile = async () => {
    try {
      const profile = await api.getProfile();
      setUser(profile);
      // Auto register user role or admin tab redirect
      if (profile.role === 'Admin') {
        setActiveTab('admin-dashboard');
      } else {
        setActiveTab('dashboard');
      }
    } catch (e) {
      handleLogout();
    }
  };

  // Load users / admin data
  useEffect(() => {
    if (user) {
      if (user.role === 'Admin') {
        loadAdminData();
      } else {
        loadUserData();
      }
    }
  }, [user, activeTab]);

  const loadUserData = async () => {
    try {
      const statsData = await api.getStats();
      setStats(statsData);
      
      const habitsData = await api.getHabits();
      setHabits(habitsData);

      const challengesData = await api.getChallenges();
      setChallenges(challengesData);

      const notificationsData = await api.getNotifications();
      setDbNotifications(notificationsData);
    } catch (err) {
      console.warn('Failed to load user dashboard data', err);
    }
  };

  const loadAdminData = async () => {
    try {
      const adminStatsData = await api.getAdminStats();
      setAdminStats(adminStatsData);

      const challengesData = await api.getChallenges();
      setChallenges(challengesData);
    } catch (err) {
      console.warn('Failed to load admin stats', err);
    }
  };

  const showBanner = (message: string, type: 'success' | 'info' | 'warning' | 'error' = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Authentication Handlers
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (isLogin) {
      try {
        const res = await api.login({ email: authEmail, password: authPassword, role: authRole });
        setToken(res.token);
        showBanner(`Welcome back, ${res.user.name}!`, 'success');
      } catch (err: any) {
        setAuthError(err.message || 'Login failed');
      }
    } else {
      if (authPassword !== authConfirmPassword) {
        setAuthError('Passwords do not match');
        return;
      }
      try {
        const res = await api.register({
          name: authName,
          email: authEmail,
          password: authPassword,
          role: authRole
        });
        setAuthSuccess(res.message + '! Please log in now.');
        setIsLogin(true);
        setAuthPassword('');
        setAuthConfirmPassword('');
      } catch (err: any) {
        setAuthError(err.message || 'Registration failed');
      }
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    showBanner('Logged out successfully', 'info');
  };

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

  // Push Subscription Hook
  const handlePushSubscribe = async () => {
    if (!('serviceWorker' in navigator)) {
      showBanner('Push notifications not supported on this browser.', 'warning');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        showBanner('Notification permission was denied. Please allow notifications in your browser settings.', 'error');
        return;
      }

      const keys = await api.getVapidPublicKey();
      const registration = await navigator.serviceWorker.ready;
      const convertedKey = urlBase64ToUint8Array(keys.publicKey);
      
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedKey
      });

      const response = await api.subscribePush(subscription);
      showBanner(response.message || 'Subscribed to push notifications successfully!', 'success');
    } catch (err: any) {
      console.error('Failed to subscribe to Web Push service', err);
      showBanner('Could not setup push notifications. Ensure permission is granted.', 'error');
    }
  };

  // Habit Logging Form Handler
  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();

    const isWater = logType === 'water';
    const amount = isWater ? waterGlasses : parseFloat(habitAmount);
    const unit = isWater ? 'glasses' : (habitType === 'sleep' ? 'hours' : 'minutes');
    const type = isWater ? 'water' : habitType;

    if (isNaN(amount) || amount <= 0) {
      showBanner('Please enter a valid logging amount.', 'error');
      return;
    }

    try {
      const response = await api.createHabit({
        type,
        amount,
        unit,
        date: new Date(`${logDate}T${logTime}:00`).toISOString(),
        notes: logNotes
      });

      if (response.offline) {
        showBanner('No network connection. Saved locally in offline queue.', 'warning');
      } else {
        showBanner('Wellness entry saved to database.', 'success');
      }

      // Reset Form fields
      setLogNotes('');
      setLogDate(new Date().toISOString().split('T')[0]);
      
      // Reload stats and tabs
      await loadUserData();
      setActiveTab('dashboard');
    } catch (err: any) {
      showBanner(err.message || 'Failed to save log entry', 'error');
    }
  };

  // Log delete operation
  const handleDeleteLog = async (id: string) => {
    try {
      await api.deleteHabit(id);
      showBanner('Habit entry deleted.', 'success');
      loadUserData();
    } catch (err: any) {
      showBanner(err.message || 'Failed to delete entry', 'error');
    }
  };

  // Admin Challenge Operations
  const handlePostChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChallengeTitle) {
      showBanner('Title is required to post challenge', 'error');
      return;
    }
    try {
      await api.createChallenge({
        title: newChallengeTitle,
        duration: newChallengeDuration
      });
      showBanner('New weekly wellness challenge published.', 'success');
      setNewChallengeTitle('');
      loadAdminData();
    } catch (err: any) {
      showBanner(err.message || 'Failed to publish challenge', 'error');
    }
  };

  const handleDeleteChallenge = async (id: string) => {
    try {
      await api.deleteChallenge(id);
      showBanner('Challenge removed successfully', 'success');
      if (user?.role === 'Admin') loadAdminData();
      else loadUserData();
    } catch (err: any) {
      showBanner(err.message || 'Failed to remove challenge', 'error');
    }
  };

  // Broadcast Web Push message
  const handleBroadcastPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pushMessage) {
      showBanner('Message cannot be empty', 'error');
      return;
    }
    try {
      const res = await api.sendNotification(pushMessage);
      showBanner(`Push broadcast complete! Sent to ${res.recipientCount} active devices.`, 'success');
      setPushMessage('');
      loadAdminData();
    } catch (err: any) {
      showBanner(err.message || 'Failed to broadcast notifications', 'error');
    }
  };

  // Sub-components rendering

  // 1. Auth Page View (Wireframe 1)
  if (!user) {
    return (
      <div className="auth-page-container">
        <div className="auth-card">
          <div className="auth-hero-panel">
            <div className="auth-hero-title">HydroTrack</div>
            <div className="auth-hero-desc">Your premium personal health and hydration companion.</div>
            <ul className="auth-hero-bullets">
              <li className="auth-hero-bullet">
                <Droplet className="logo-icon" /> Track daily water intake
              </li>
              <li className="auth-hero-bullet">
                <Flame className="logo-icon" /> Build healthy habit streaks
              </li>
              <li className="auth-hero-bullet">
                <Activity className="logo-icon" /> Works offline as a PWA
              </li>
            </ul>
          </div>
          <div className="auth-form-panel">
            <div className="auth-tabs">
              <button 
                className={`auth-tab ${isLogin ? 'active' : ''}`}
                onClick={() => { setIsLogin(true); setAuthError(''); setAuthSuccess(''); }}
              >
                Log In
              </button>
              <button 
                className={`auth-tab ${!isLogin ? 'active' : ''}`}
                onClick={() => { setIsLogin(false); setAuthError(''); setAuthSuccess(''); }}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleAuthSubmit}>
              {authError && <div className="alert alert-error">{authError}</div>}
              {authSuccess && <div className="alert alert-success">{authSuccess}</div>}

              {!isLogin && (
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={authName} 
                    onChange={e => setAuthName(e.target.value)} 
                    placeholder="John Doe" 
                    required 
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  value={authEmail} 
                  onChange={e => setAuthEmail(e.target.value)} 
                  placeholder="name@company.com" 
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  value={authPassword} 
                  onChange={e => setAuthPassword(e.target.value)} 
                  placeholder="••••••••" 
                  required 
                />
              </div>

              {!isLogin && (
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    value={authConfirmPassword} 
                    onChange={e => setAuthConfirmPassword(e.target.value)} 
                    placeholder="••••••••" 
                    required 
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Account Role</label>
                <div className="role-selector">
                  <button 
                    type="button" 
                    className={`role-btn ${authRole === 'User' ? 'active' : ''}`}
                    onClick={() => setAuthRole('User')}
                  >
                    User
                  </button>
                  <button 
                    type="button" 
                    className={`role-btn ${authRole === 'Admin' ? 'active' : ''}`}
                    onClick={() => setAuthRole('Admin')}
                  >
                    Admin
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-primary">
                {isLogin ? 'Log In' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // 2. Regular User Dashboard (Wireframe 2 & Wireframe 3)
  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div>
          <div className="logo">
            <Droplet className="logo-icon" fill="currentColor" />
            <span>HydroTrack</span>
          </div>

          <nav className="nav-links">
            {user.role === 'User' ? (
              <>
                <button 
                  className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                >
                  <LayoutDashboard size={20} /> Dashboard
                </button>
                <button 
                  className={`nav-link ${activeTab === 'log-entry' ? 'active' : ''}`}
                  onClick={() => setActiveTab('log-entry')}
                >
                  <ClipboardList size={20} /> Log Entry
                </button>
                <button 
                  className={`nav-link ${activeTab === 'challenges' ? 'active' : ''}`}
                  onClick={() => setActiveTab('challenges')}
                >
                  <Trophy size={20} /> Challenges
                </button>
                <button 
                  className={`nav-link ${activeTab === 'profile' ? 'active' : ''}`}
                  onClick={() => setActiveTab('profile')}
                >
                  <UserIcon size={20} /> Profile
                </button>
              </>
            ) : (
              <>
                <button 
                  className={`nav-link ${activeTab === 'admin-dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('admin-dashboard')}
                >
                  <LayoutDashboard size={20} /> Admin Panel
                </button>
                <button 
                  className={`nav-link ${activeTab === 'challenges' ? 'active' : ''}`}
                  onClick={() => setActiveTab('challenges')}
                >
                  <Trophy size={20} /> Challenges Listing
                </button>
              </>
            )}
          </nav>
        </div>

        <div>
          <button onClick={handleLogout} className="nav-link" style={{ color: '#ef4444' }}>
            <LogOut size={20} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <main className="main-content">
        <header className="header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontWeight: 600, fontSize: '1.1rem' }}>
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1).replace('-', ' ')}
            </span>
            {isOnline ? (
              <span className="status-badge done"><Wifi size={14} /> Online</span>
            ) : (
              <span className="status-badge offline pulse"><WifiOff size={14} /> Offline</span>
            )}
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', position: 'relative' }}>
            {user.role === 'User' && (
              <>
                <button 
                  onClick={() => {
                    setShowReminders(!showReminders);
                    api.getNotifications().then(data => setDbNotifications(data));
                  }} 
                  className="btn btn-outline" 
                  style={{ padding: '0.4rem 0.8rem', width: 'auto', display: 'flex', gap: '0.25rem', alignItems: 'center' }}
                >
                  <Bell size={16} /> Reminders
                  {dbNotifications.length > 0 && (
                    <span style={{ backgroundColor: '#ef4444', color: '#ffffff', fontSize: '0.65rem', padding: '0.1rem 0.35rem', borderRadius: '999px', marginLeft: '0.25rem' }}>
                      {dbNotifications.length}
                    </span>
                  )}
                </button>

                {showReminders && (
                  <div className="panel" style={{ 
                    position: 'absolute', 
                    top: '45px', 
                    right: '0', 
                    width: '320px', 
                    zIndex: 100, 
                    boxShadow: 'var(--shadow-md)', 
                    maxHeight: '400px', 
                    overflowY: 'auto',
                    border: '1px solid var(--border-color)',
                    background: '#ffffff',
                    padding: '1rem',
                    textAlign: 'left'
                  }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>System Reminders</span>
                      <button onClick={handlePushSubscribe} className="btn btn-primary" style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}>
                        Enable Alerts
                      </button>
                    </div>
                    <hr style={{ margin: '0.5rem 0', borderColor: '#f1f5f9' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {dbNotifications.length === 0 ? (
                        <div style={{ color: '#94a3b8', fontSize: '0.75rem', textAlign: 'center', padding: '1rem' }}>
                          No reminders posted by administrator.
                        </div>
                      ) : (
                        dbNotifications.map((n: any) => (
                          <div key={n._id} style={{ padding: '0.5rem', borderRadius: '0.35rem', backgroundColor: '#f8fafc', borderLeft: '3px solid var(--primary)', fontSize: '0.8rem' }}>
                            <div style={{ color: 'var(--text-main)', wordBreak: 'break-word' }}>{n.message}</div>
                            <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: '0.25rem' }}>
                              {new Date(n.sentAt).toLocaleDateString()} {new Date(n.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>
                {user.name.charAt(0)}
              </div>
              <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>Hi {user.name}</span>
            </div>
          </div>
        </header>

        <div className="content-body">
          {/* Push notification alerts */}
          {notification && (
            <div className={`alert alert-${notification.type}`}>
              {notification.message}
            </div>
          )}

          {/* TAB 1: User Dashboard (Wireframe 2) */}
          {activeTab === 'dashboard' && user.role === 'User' && (
            <div>
              {/* Dashboard Stat Cards */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-header">
                    <span>Glasses Today</span>
                    <Droplet className="stat-icon" style={{ color: '#3b82f6' }} />
                  </div>
                  <div className="stat-value">{stats.waterToday}</div>
                  <div className="stat-label">Goal: 8 glasses</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Day Streak</span>
                    <Flame className="stat-icon" style={{ color: '#f59e0b' }} />
                  </div>
                  <div className="stat-value">{stats.streak.currentStreak}</div>
                  <div className="stat-label">Keep going!</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Active Challenges</span>
                    <Award className="stat-icon" style={{ color: '#10b981' }} />
                  </div>
                  <div className="stat-value">{challenges.length}</div>
                  <div className="stat-label">In progress</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Sleep Last Night</span>
                    <Moon className="stat-icon" style={{ color: '#8b5cf6' }} />
                  </div>
                  <div className="stat-value">{stats.sleepToday}h</div>
                  <div className="stat-label">Goal: 8 hours</div>
                </div>
              </div>

              {/* Goal Progress bar */}
              <div className="panel">
                <h3 className="panel-title">Daily Water Goal Progress</h3>
                <div className="progress-bar-container">
                  <div 
                    className={`progress-bar-fill ${stats.waterToday >= 8 ? 'success' : ''}`} 
                    style={{ width: `${Math.min((stats.waterToday / 8) * 100, 100)}%` }}
                  ></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'between', fontSize: '0.875rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{stats.waterToday} of 8 glasses</span>
                  <span style={{ marginLeft: 'auto', fontWeight: 600 }}>
                    {stats.waterToday >= 8 ? 'Goal Met!' : 'Keep drinking water!'}
                  </span>
                </div>
              </div>

              {/* Action buttons & Checklist */}
              <div className="dashboard-layout">
                <div>
                  <div className="panel">
                    <div className="panel-title">
                      <span>Today's Habits</span>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button onClick={() => { setLogType('water'); setActiveTab('log-entry'); }} className="btn btn-outline" style={{ width: 'auto', padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
                          + Log Water
                        </button>
                        <button onClick={() => { setLogType('habit'); setActiveTab('log-entry'); }} className="btn btn-outline" style={{ width: 'auto', padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
                          + Log Habit
                        </button>
                      </div>
                    </div>

                    <table className="habits-table">
                      <thead>
                        <tr>
                          <th>Habit Type</th>
                          <th>Logged Amount</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {habits.length === 0 ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                              No habits logged today yet. Click the buttons above to log!
                            </td>
                          </tr>
                        ) : (
                          habits.map((item) => (
                            <tr key={item._id}>
                              <td style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', border: 'none', padding: '0.75rem 1rem' }}>
                                {item.type === 'water' && <Droplet size={16} color="#3b82f6" />}
                                {item.type === 'sleep' && <Moon size={16} color="#8b5cf6" />}
                                {item.type === 'exercise' && <Activity size={16} color="#10b981" />}
                                <span style={{ textTransform: 'capitalize' }}>{item.type}</span>
                              </td>
                              <td>{item.amount} {item.unit}</td>
                              <td>
                                {item.offline ? (
                                  <span className="status-badge offline">Offline Queue</span>
                                ) : (
                                  <span className="status-badge done">Logged</span>
                                )}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button 
                                  onClick={() => handleDeleteLog(item._id)} 
                                  style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <div className="panel">
                    <h3 className="panel-title">Active Weekly Challenge</h3>
                    {challenges.length === 0 ? (
                      <div style={{ color: '#94a3b8', fontSize: '0.875rem', textAlign: 'center', padding: '1rem 0' }}>
                        No active challenges published by admin yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{challenges[0].title}</div>
                        <div style={{ fontSize: '0.875rem', color: '#64748b' }}>Duration: {challenges[0].duration} Days</div>
                        <div className="progress-bar-container" style={{ margin: '0.25rem 0' }}>
                          <div className="progress-bar-fill" style={{ width: '60%', backgroundColor: '#10b981' }}></div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'between', fontSize: '0.75rem', color: '#64748b' }}>
                          <span>4 of 7 days completed</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="panel" style={{ background: 'linear-gradient(to bottom, #ffffff, #f8fafc)' }}>
                    <h3 className="panel-title">Quick Stats</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748b' }}>Weekly Average</span>
                        <span style={{ fontWeight: 600 }}>6.5 glasses/day</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748b' }}>Best Streak</span>
                        <span style={{ fontWeight: 600 }}>{stats.streak.bestStreak} days</span>
                      </div>
                    </div>
                  </div>

                  <div className="panel">
                    <h3 className="panel-title">Announcements</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {dbNotifications.length === 0 ? (
                        <div style={{ color: '#94a3b8', fontSize: '0.875rem', textAlign: 'center', padding: '0.5rem 0' }}>
                          No recent announcements from admin.
                        </div>
                      ) : (
                        dbNotifications.slice(0, 3).map((n: any) => (
                          <div key={n._id} style={{ borderLeft: '3px solid var(--primary)', paddingLeft: '0.5rem', fontSize: '0.825rem' }}>
                            <div style={{ color: 'var(--text-main)', fontWeight: 500 }}>{n.message}</div>
                            <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                              {new Date(n.sentAt).toLocaleDateString()} {new Date(n.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Log Habit Entry (Wireframe 3) */}
          {activeTab === 'log-entry' && (
            <div style={{ maxWidth: '600px', margin: '0 auto' }}>
              <div className="panel">
                <h3 className="panel-title">Log Today's Entry</h3>
                
                <div className="log-toggle-container">
                  <button 
                    type="button" 
                    className={`log-toggle-btn ${logType === 'water' ? 'active' : ''}`}
                    onClick={() => setLogType('water')}
                  >
                    <Droplet size={18} /> Water
                  </button>
                  <button 
                    type="button" 
                    className={`log-toggle-btn ${logType === 'habit' ? 'active' : ''}`}
                    onClick={() => setLogType('habit')}
                  >
                    <Activity size={18} /> Habit
                  </button>
                </div>

                <form onSubmit={handleSaveLog}>
                  {logType === 'water' ? (
                    <div>
                      <label className="form-label">How many glasses did you drink?</label>
                      <div className="tap-selector-grid">
                        {[1, 2, 3, 4, 5].map((num) => (
                          <div 
                            key={num} 
                            className={`tap-selector-item ${waterGlasses === num ? 'active' : ''}`}
                            onClick={() => setWaterGlasses(num)}
                          >
                            {num}
                            <span className="tap-selector-subtext">glass</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ textAlign: 'center', fontSize: '0.875rem', color: '#64748b', marginBottom: '1.5rem' }}>
                        Selected: {waterGlasses} glasses — tap to change
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="form-group">
                        <label className="form-label">Wellness Habit</label>
                        <select 
                          className="form-select" 
                          value={habitType} 
                          onChange={e => {
                            setHabitType(e.target.value as 'sleep' | 'exercise');
                            setHabitAmount(e.target.value === 'sleep' ? '7' : '30');
                          }}
                        >
                          <option value="sleep">Sleep (Hours)</option>
                          <option value="exercise">Exercise (Minutes)</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Amount</label>
                        <input 
                          type="number" 
                          className="form-input" 
                          value={habitAmount} 
                          onChange={e => setHabitAmount(e.target.value)} 
                          min="1" 
                          required 
                        />
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Date</label>
                      <input 
                        type="date" 
                        className="form-input" 
                        value={logDate} 
                        onChange={e => setLogDate(e.target.value)} 
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Time</label>
                      <input 
                        type="time" 
                        className="form-input" 
                        value={logTime} 
                        onChange={e => setLogTime(e.target.value)} 
                        required 
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Notes (optional)</label>
                    <textarea 
                      className="form-textarea" 
                      rows={3} 
                      value={logNotes} 
                      onChange={e => setLogNotes(e.target.value)} 
                      placeholder="Add a note e.g. after gym session"
                    ></textarea>
                  </div>

                  <button type="submit" className="btn btn-primary">
                    Save Entry
                  </button>
                  
                  <div style={{ textAlign: 'center', fontSize: '0.75rem', color: '#94a3b8', marginTop: '1rem' }}>
                    Entry saved to MongoDB • Syncs when online • Works Offline (PWA)
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 3: Challenges view (Regular and Admin) */}
          {activeTab === 'challenges' && (
            <div>
              <div className="panel">
                <h3 className="panel-title">Active Weekly Challenges</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {challenges.length === 0 ? (
                    <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>
                      No weekly challenges running currently.
                    </div>
                  ) : (
                    challenges.map((c) => (
                      <div key={c._id} className="panel" style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', border: '1px solid #e2e8f0', margin: 0 }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{c.title}</div>
                          <div style={{ fontSize: '0.875rem', color: '#64748b' }}>Duration: {c.duration} Days</div>
                        </div>
                        {user.role === 'Admin' && (
                          <button 
                            onClick={() => handleDeleteChallenge(c._id)} 
                            className="btn btn-danger" 
                            style={{ width: 'auto', padding: '0.5rem' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Profile View */}
          {activeTab === 'profile' && (
            <div style={{ maxWidth: '600px', margin: '0 auto' }}>
              <div className="panel">
                <h3 className="panel-title">Your Profile</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ width: 64, height: 64, borderRadius: '50%', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', fontWeight: 600 }}>
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <h4 style={{ fontWeight: 700, fontSize: '1.25rem' }}>{user.name}</h4>
                      <p style={{ color: '#64748b', fontSize: '0.875rem' }}>Role: {user.role}</p>
                    </div>
                  </div>
                  <hr style={{ border: 0, borderTop: '1px solid #e2e8f0' }} />
                  <div>
                    <label className="form-label">Email Address</label>
                    <input type="text" className="form-input" value={user.email} disabled />
                  </div>
                  <div>
                    <label className="form-label">Active Device Push Subscription</label>
                    <button onClick={handlePushSubscribe} className="btn btn-outline">
                      Register Device Notification Token
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Admin Dashboard Panel (Wireframe 4) */}
          {activeTab === 'admin-dashboard' && user.role === 'Admin' && (
            <div>
              {/* Admin Stat Cards */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-header">
                    <span>Total Users</span>
                    <UserCheck className="stat-icon" style={{ color: '#3b82f6' }} />
                  </div>
                  <div className="stat-value">{adminStats.totalUsers}</div>
                  <div className="stat-label">Registered accounts</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Active Challenges</span>
                    <Trophy className="stat-icon" style={{ color: '#f59e0b' }} />
                  </div>
                  <div className="stat-value">{adminStats.activeChallenges}</div>
                  <div className="stat-label">Running this week</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Notifications Sent Today</span>
                    <Bell className="stat-icon" style={{ color: '#10b981' }} />
                  </div>
                  <div className="stat-value">{adminStats.notificationsSentToday}</div>
                  <div className="stat-label">Web push broadcasts</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Engagement Rate</span>
                    <Activity className="stat-icon" style={{ color: '#8b5cf6' }} />
                  </div>
                  <div className="stat-value">{adminStats.engagementRate}%</div>
                  <div className="stat-label">Average interaction</div>
                </div>
              </div>

              {/* Forms side-by-side */}
              <div className="dashboard-layout">
                <div>
                  <div className="panel">
                    <h3 className="panel-title">Post New Weekly Challenge</h3>
                    <form onSubmit={handlePostChallenge}>
                      <div className="form-group">
                        <label className="form-label">Challenge Title</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          value={newChallengeTitle}
                          onChange={e => setNewChallengeTitle(e.target.value)}
                          placeholder="e.g. Drink 3L of water every day this week"
                          required 
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Duration (Days)</label>
                        <select 
                          className="form-select" 
                          value={newChallengeDuration}
                          onChange={e => setNewChallengeDuration(parseInt(e.target.value))}
                        >
                          <option value="7">7 Days (Weekly)</option>
                          <option value="14">14 Days</option>
                          <option value="30">30 Days</option>
                        </select>
                      </div>
                      <button type="submit" className="btn btn-accent">Post Challenge</button>
                    </form>
                  </div>

                  <div className="panel">
                    <h3 className="panel-title">Active Challenges List</h3>
                    <table className="habits-table">
                      <thead>
                        <tr>
                          <th>Challenge Title</th>
                          <th>Duration</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {challenges.length === 0 ? (
                          <tr>
                            <td colSpan={3} style={{ textAlign: 'center', color: '#94a3b8' }}>No challenges posted.</td>
                          </tr>
                        ) : (
                          challenges.map(c => (
                            <tr key={c._id}>
                              <td>{c.title}</td>
                              <td>{c.duration} Days</td>
                              <td style={{ textAlign: 'right' }}>
                                <button 
                                  onClick={() => handleDeleteChallenge(c._id)} 
                                  style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <div className="panel">
                    <h3 className="panel-title">Send Push Notification to All Users</h3>
                    <form onSubmit={handleBroadcastPush}>
                      <div className="form-group">
                        <label className="form-label">Notification Message</label>
                        <textarea 
                          className="form-textarea" 
                          rows={4} 
                          value={pushMessage}
                          onChange={e => setPushMessage(e.target.value)}
                          placeholder="e.g. Don't forget to drink water today! Stay hydrated."
                          required
                        ></textarea>
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        <Send size={16} /> Send Push to All Users
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
