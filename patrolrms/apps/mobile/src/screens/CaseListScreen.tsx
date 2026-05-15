import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { casesApi, queueApi } from '../api/endpoints';
import { useAuthStore } from '../store/authStore';
import { StatusBadge, PriorityBar, Modal } from '../components/ui';
import { CRIME_TYPES } from '../types';
import type { Case } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || '';

export default function CaseListScreen() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, currentLocation, token } = useAuthStore();

  const [search, setSearch] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newCrimeType, setNewCrimeType] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['cases', currentLocation?.id, search],
    queryFn: () => casesApi.list({ location: currentLocation?.id, search }),
  });

  const { data: qStats } = useQuery({
    queryKey: ['queue-stats', currentLocation?.id],
    queryFn: () => queueApi.stats({ location: currentLocation?.id }),
    enabled: user?.role !== 'officer',
  });

  useEffect(() => {
    if (qStats) setPendingCount(qStats.pending);
  }, [qStats]);

  useEffect(() => {
    if (!token || !WS_URL) return;
    const ws = new WebSocket(`${WS_URL}/queue/ws?token=${token}`);
    ws.onopen = () => {
      if (currentLocation?.id) ws.send(JSON.stringify({ type: 'set_location', location_id: currentLocation.id }));
    };
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'queue_update') {
        setPendingCount((n) => n + 1);
        qc.invalidateQueries({ queryKey: ['cases'] });
      }
    };
    return () => ws.close();
  }, [token, currentLocation, qc]);

  const createCase = useMutation({
    mutationFn: () => casesApi.create({ crime_type: newCrimeType, location_id: currentLocation?.id }),
    onSuccess: (newCase) => {
      setShowNewModal(false);
      qc.invalidateQueries({ queryKey: ['cases'] });
      navigate(`/cases/${newCase.id}/action`);
    },
  });

  const cases: Case[] = data?.cases || [];

  return (
    <div className="h-full flex flex-col bg-bg">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-border shrink-0">
        <div>
          <h1 className="font-bold text-lg text-text">Case Queue</h1>
          <p className="text-xs text-textMuted">{currentLocation?.label || 'No location set'}</p>
        </div>
        <div className="flex items-center gap-3">
          {user?.role !== 'officer' && (
            <button
              onClick={() => navigate('/queue')}
              className="relative px-4 py-2 bg-[#1a1a2e] text-white text-sm font-bold rounded-lg flex items-center gap-2 hover:bg-[#2d2d45] transition-colors"
            >
              Supervisor Queue
              {pendingCount > 0 && (
                <span className="bg-danger text-white text-[10px] font-bold min-w-[20px] h-5 rounded-full flex items-center justify-center px-1">
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              )}
            </button>
          )}
          <button
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 bg-accent text-white text-sm font-bold rounded-lg hover:bg-accentHov transition-colors"
          >
            + New Case
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-6 py-3 bg-white border-b border-border shrink-0">
        <div className="relative max-w-lg">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by case number, crime type, or officer…"
            className="w-full pl-8 pr-3 py-2 bg-surfaceAlt border border-border rounded-lg text-sm focus:outline-none focus:border-borderFocus"
          />
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 bg-white z-10" style={{ borderBottom: '2px solid #e1e4e8' }}>
            <tr>
              {['Case Number', 'Crime Type', 'Officer', 'Date', 'Priority', 'Status', ''].map((h) => (
                <th
                  key={h}
                  className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-textSub whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-textMuted text-sm">
                  Loading cases…
                </td>
              </tr>
            )}
            {!isLoading && cases.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-textMuted text-sm">
                  No cases found
                </td>
              </tr>
            )}
            {cases.map((c) => (
              <tr
                key={c.id}
                className="border-b border-border hover:bg-surfaceAlt cursor-pointer transition-colors"
                onClick={() => navigate(`/cases/${c.id}/action`)}
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <PriorityBar priority={c.priority} />
                    <span className="font-mono font-bold text-sm text-text">{c.case_number}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-sm text-text max-w-[200px] truncate">{c.crime_type}</td>
                <td className="px-5 py-3.5 text-sm text-textSub whitespace-nowrap">{c.officer_name || '—'}</td>
                <td className="px-5 py-3.5 text-sm text-textMuted whitespace-nowrap">{c.incident_date || '—'}</td>
                <td className="px-5 py-3.5"><StatusBadge status={c.priority} /></td>
                <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
                <td className="px-5 py-3.5 text-right">
                  <span className="text-xs font-semibold text-accent hover:underline">Open →</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New Case Modal */}
      {showNewModal && (
        <Modal title="New Case" onClose={() => setShowNewModal(false)}>
          <div className="flex flex-col gap-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-textSub">Crime Type</label>
            <select
              value={newCrimeType}
              onChange={(e) => setNewCrimeType(e.target.value)}
              className="w-full bg-surfaceAlt border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-borderFocus"
            >
              <option value="">Select crime type…</option>
              {CRIME_TYPES.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
            </select>
            <button
              onClick={() => createCase.mutate()}
              disabled={!newCrimeType || createCase.isPending}
              className="w-full py-3 bg-accent text-white font-bold rounded-lg disabled:opacity-50 hover:bg-accentHov transition-colors"
            >
              {createCase.isPending ? 'Creating…' : 'Create Case'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
