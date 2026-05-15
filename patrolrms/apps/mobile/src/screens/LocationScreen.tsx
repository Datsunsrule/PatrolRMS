import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { locationsApi, adminApi, authApi } from '../api/endpoints';
import { useAuthStore } from '../store/authStore';
import type { Location } from '../types';

type AdminTab = 'Users' | 'Statistics' | 'Reports';

export default function LocationScreen() {
  const navigate = useNavigate();
  const { user, currentLocation, setCurrentLocation } = useAuthStore();
  const [adminTab, setAdminTab] = useState<AdminTab>('Users');
  const [selected, setSelected] = useState<Location | null>(currentLocation);

  const { data: locations = [] } = useQuery({ queryKey: ['locations'], queryFn: locationsApi.list });
  const { data: users = [] } = useQuery({ queryKey: ['admin-users'], queryFn: adminApi.users });
  const { data: stats } = useQuery({ queryKey: ['admin-stats'], queryFn: adminApi.stats, enabled: adminTab !== 'Users' });

  async function handleGo() {
    if (!selected) return;
    await authApi.updateMe({ current_location_id: selected.id });
    setCurrentLocation(selected);
    navigate('/cases');
  }

  const isAdmin = user?.role === 'admin' || user?.role === 'supervisor';

  return (
    <div
      className="h-full flex relative overflow-hidden"
      style={{ backgroundImage: `url('/bronco-bg.jpg')`, backgroundSize: 'cover', backgroundPosition: 'center 40%' }}
    >
      <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.5)' }} />

      <div className="relative z-10 flex w-full h-full">
        {/* Left — Location picker */}
        <div className="w-80 flex flex-col h-full p-6" style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)', borderRight: '1px solid rgba(255,255,255,0.1)' }}>
          <div className="mb-5">
            <h2 className="text-white text-lg font-bold">Select Location</h2>
            <p className="text-white/50 text-sm">{user?.full_name} · {user?.rank}</p>
          </div>

          <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
            {(locations as Location[]).map((loc) => (
              <button
                key={loc.id}
                onClick={() => setSelected(loc)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all"
                style={{
                  background: selected?.id === loc.id ? 'rgba(200,118,10,0.85)' : 'rgba(0,0,0,0.3)',
                  border: selected?.id === loc.id ? '1px solid #c8760a' : '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <div className="flex-1">
                  <div className="text-white font-semibold text-sm">{loc.label}</div>
                  <div className="text-white/50 text-xs">{loc.code} · {loc.type}</div>
                </div>
                {loc.id === user?.default_location && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white px-2 py-0.5 rounded-full shrink-0">
                    Home
                  </span>
                )}
                {selected?.id === loc.id && (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                    <polyline points="20,6 9,17 4,12" />
                  </svg>
                )}
              </button>
            ))}
          </div>

          <div className="mt-4 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <button
              onClick={handleGo}
              disabled={!selected}
              className="w-full py-3.5 rounded-xl font-bold text-white text-sm disabled:opacity-40 transition-all"
              style={{ background: selected ? '#c8760a' : '#555', boxShadow: selected ? '0 4px 16px rgba(200,118,10,0.4)' : 'none' }}
            >
              Go to Cases →
            </button>
          </div>
        </div>

        {/* Right — Administration panel */}
        {isAdmin && (
          <div className="flex-1 flex flex-col h-full p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-white text-lg font-bold">Administration</h2>
              <div className="flex gap-2">
                {(['Users', 'Statistics', 'Reports'] as AdminTab[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setAdminTab(t)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                    style={{
                      background: adminTab === t ? '#c8760a' : 'rgba(255,255,255,0.1)',
                      color: adminTab === t ? '#fff' : 'rgba(255,255,255,0.6)',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {adminTab === 'Users' && (
                <div className="grid grid-cols-2 gap-3">
                  {(users as any[]).map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl"
                      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.08)' }}
                    >
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                        style={{ background: 'rgba(200,118,10,0.3)' }}>
                        {u.full_name[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-white text-sm font-semibold truncate">{u.full_name}</div>
                        <div className="text-white/50 text-xs">{u.badge_number} · {u.rank}</div>
                      </div>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${u.active ? 'bg-successLight text-success' : 'bg-dangerLight text-danger'}`}>
                        {u.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {adminTab === 'Statistics' && stats && (
                <div className="grid grid-cols-3 gap-4">
                  {stats.reports_by_type?.map((r: any) => (
                    <div
                      key={r.report_type}
                      className="px-5 py-4 rounded-xl text-center"
                      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.08)' }}
                    >
                      <div className="text-accent text-3xl font-bold">{r.count}</div>
                      <div className="text-white/60 text-xs capitalize mt-1">{r.report_type}</div>
                    </div>
                  ))}
                </div>
              )}

              {adminTab === 'Reports' && stats && (
                <div className="flex flex-col gap-2">
                  {stats.recent_activity?.slice(0, 30).map((a: any) => (
                    <div
                      key={a.id}
                      className="flex items-center gap-4 px-4 py-2.5 rounded-xl"
                      style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)', border: '1px solid rgba(255,255,255,0.07)' }}
                    >
                      <div className="flex-1">
                        <span className="text-white text-xs font-semibold">{a.action}</span>
                        <span className="text-white/40 text-xs mx-2">·</span>
                        <span className="text-white/60 text-xs">{a.resource}</span>
                      </div>
                      <div className="text-white/35 text-[11px] whitespace-nowrap">
                        {new Date(a.occurred_at).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* If not admin, fill remaining space gracefully */}
        {!isAdmin && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-white/20 text-6xl mb-4">🏠</div>
              <p className="text-white/50 text-sm">Select a location and click <strong className="text-white/70">Go to Cases</strong></p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
