import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { queueApi } from '../api/endpoints';
import { PatrolLogo } from './ui';

function NavIcon({ d }: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function Sidebar() {
  const { user, currentLocation, logout } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const { data: stats } = useQuery({
    queryKey: ['queue-stats', currentLocation?.id],
    queryFn: () => queueApi.stats({ location: currentLocation?.id }),
    enabled: user?.role !== 'officer',
    refetchInterval: 30_000,
  });

  const pendingCount = stats?.pending ?? 0;

  const navItems = [
    {
      path: '/',
      label: 'Home',
      icon: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
      show: true,
    },
    {
      path: '/cases',
      label: 'Cases',
      icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8',
      show: true,
    },
    {
      path: '/queue',
      label: 'Supervisor Queue',
      icon: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2 M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2 M9 14l2 2 4-4',
      badge: pendingCount,
      show: user?.role === 'supervisor' || user?.role === 'admin',
    },
  ];

  return (
    <div className="w-56 bg-[#0d0d1a] flex flex-col text-white shrink-0" style={{ borderRight: '1px solid rgba(255,255,255,0.06)' }}>
      {/* Logo */}
      <div className="px-5 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3">
          <PatrolLogo size={34} />
          <div>
            <div style={{ fontFamily: 'Georgia, serif', color: '#e8dfc0', fontWeight: 700, fontSize: 14 }}>PatrolRMS</div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.3)' }}>Records Management</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-3 flex flex-col gap-0.5">
        {navItems.filter((i) => i.show).map((item) => {
          const active =
            pathname === item.path ||
            (item.path !== '/' && pathname.startsWith(item.path));
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active
                  ? 'bg-accent text-white'
                  : 'text-white/60 hover:text-white hover:bg-white/8'
              }`}
              style={active ? { boxShadow: '0 2px 8px rgba(200,118,10,0.3)' } : undefined}
            >
              <NavIcon d={item.icon} />
              <span className="flex-1 text-left">{item.label}</span>
              {(item.badge ?? 0) > 0 && (
                <span className="bg-danger text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                  {(item.badge ?? 0) > 99 ? '99+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User block */}
      <div className="px-4 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-accent font-bold text-sm shrink-0"
            style={{ background: 'rgba(200,118,10,0.15)', border: '1px solid rgba(200,118,10,0.25)' }}>
            {user?.full_name?.[0] ?? '?'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-xs font-semibold truncate">{user?.full_name}</div>
            <div className="text-[10px] truncate" style={{ color: 'rgba(255,255,255,0.4)' }}>{user?.badge_number} · {user?.rank}</div>
          </div>
        </div>

        {currentLocation && (
          <div className="px-3 py-2 rounded-lg mb-3" style={{ background: 'rgba(200,118,10,0.12)', border: '1px solid rgba(200,118,10,0.2)' }}>
            <div className="text-accent text-xs font-bold">{currentLocation.code}</div>
            <div className="text-[11px] truncate" style={{ color: 'rgba(255,255,255,0.45)' }}>{currentLocation.label}</div>
          </div>
        )}

        <button
          onClick={() => { logout(); navigate('/login'); }}
          className="w-full py-2 text-xs font-semibold rounded-lg transition-all"
          style={{ color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.1)' }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.8)';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.25)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.4)';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)';
          }}
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}

export default function DesktopShell() {
  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
