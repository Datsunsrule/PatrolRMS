import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queueApi, reportsApi } from '../api/endpoints';
import { useAuthStore } from '../store/authStore';
import { StatusBadge, Modal, Btn } from '../components/ui';
import type { Report } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || '';

function elapsed(isoDate?: string) {
  if (!isoDate) return '—';
  const ms = Date.now() - new Date(isoDate).getTime();
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

const REPORT_LABELS: Record<string, string> = {
  case: 'Case / Incident',
  arrest: 'Arrest',
  property: 'Property & Evidence',
  collision: 'Traffic Collision',
  tow: 'Tow / Impound',
  deputy: "Deputy's Report",
  digital: 'Digital Evidence',
};

export default function SupervisorQueue() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, currentLocation, token } = useAuthStore();

  const [rejectModal, setRejectModal] = useState<Report | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');

  const { data: reports = [], refetch } = useQuery({
    queryKey: ['queue', currentLocation?.id],
    queryFn: () => queueApi.list({ location: currentLocation?.id, status: 'Pending' }),
  });

  const { data: stats } = useQuery({
    queryKey: ['queue-stats', currentLocation?.id],
    queryFn: () => queueApi.stats({ location: currentLocation?.id }),
  });

  useEffect(() => {
    if (!token || !WS_URL) return;
    const ws = new WebSocket(`${WS_URL}/queue/ws?token=${token}`);
    ws.onopen = () => {
      if (currentLocation?.id) ws.send(JSON.stringify({ type: 'set_location', location_id: currentLocation.id }));
    };
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'queue_update') refetch();
    };
    return () => ws.close();
  }, [token, currentLocation, refetch]);

  const approve = useMutation({
    mutationFn: (id: string) => reportsApi.approve(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['queue'] }),
  });

  const reject = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) => reportsApi.reject(id, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['queue'] });
      setRejectModal(null);
      setRejectNotes('');
    },
  });

  return (
    <div className="h-full flex flex-col bg-bg">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-border shrink-0">
        <div>
          <h1 className="font-bold text-lg text-text">Supervisor Queue</h1>
          <p className="text-xs text-textMuted">{currentLocation?.label} · {user?.full_name}</p>
        </div>
        <span className="px-3 py-1.5 bg-accentLight text-accent text-xs font-bold rounded-lg border border-accent/20">
          {currentLocation?.code}
        </span>
      </div>

      {/* Stats */}
      {stats && (
        <div className="flex gap-6 px-8 py-4 bg-white border-b border-border shrink-0">
          {[
            { label: 'Pending', value: stats.pending, color: 'text-warning', bg: 'bg-warningLight' },
            { label: 'Approved Today', value: stats.approved_today, color: 'text-success', bg: 'bg-successLight' },
            { label: 'Rejected Today', value: stats.rejected_today, color: 'text-danger', bg: 'bg-dangerLight' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`flex items-center gap-3 px-5 py-3 rounded-xl ${bg}`}>
              <span className={`text-3xl font-bold ${color}`}>{value}</span>
              <span className="text-xs font-semibold text-textSub uppercase tracking-wider leading-tight">{label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        {reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-textMuted">
            <div className="text-5xl mb-4">✓</div>
            <p className="font-semibold">Queue is clear</p>
            <p className="text-sm mt-1">No pending reports</p>
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 bg-white z-10" style={{ borderBottom: '2px solid #e1e4e8' }}>
              <tr>
                {['Report Type', 'Case Number', 'Officer', 'Badge', 'Submitted', 'Wait', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-textSub whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(reports as Report[]).map((r) => (
                <tr key={r.id} className="border-b border-border hover:bg-surfaceAlt transition-colors">
                  <td className="px-5 py-3.5 text-sm font-semibold text-text whitespace-nowrap">
                    {REPORT_LABELS[r.report_type] || r.report_type}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-sm font-bold text-text whitespace-nowrap">{r.case_number}</td>
                  <td className="px-5 py-3.5 text-sm text-textSub">{r.officer_name}</td>
                  <td className="px-5 py-3.5 text-sm text-textMuted">{r.badge_number}</td>
                  <td className="px-5 py-3.5 text-sm text-textMuted whitespace-nowrap">
                    {r.submitted_at ? new Date(r.submitted_at).toLocaleString() : '—'}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="text-xs font-bold text-warning bg-warningLight px-2 py-0.5 rounded-full whitespace-nowrap">
                      {elapsed(r.submitted_at)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => approve.mutate(r.id)}
                        disabled={approve.isPending}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-success bg-successLight rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50"
                      >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <polyline points="20,6 9,17 4,12" />
                        </svg>
                        Approve
                      </button>
                      <button
                        onClick={() => { setRejectModal(r); setRejectNotes(''); }}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-danger bg-dangerLight rounded-lg hover:bg-red-100 transition-colors"
                      >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                        Reject
                      </button>
                      <button
                        onClick={() => navigate(`/reports/${r.id}/${r.report_type}`)}
                        className="px-3 py-1.5 text-xs font-bold text-textSub bg-surfaceAlt rounded-lg hover:bg-border transition-colors border border-border"
                      >
                        View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Reject modal */}
      {rejectModal && (
        <Modal title="Reject Report" onClose={() => setRejectModal(null)}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-textSub">
              Rejecting <strong>{rejectModal.case_number}</strong> — {REPORT_LABELS[rejectModal.report_type]}
            </p>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-textSub mb-1">
                Rejection Notes (required)
              </label>
              <textarea
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                rows={4}
                className="w-full bg-surfaceAlt border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-borderFocus resize-none"
                placeholder="Explain what needs to be corrected…"
              />
            </div>
            <div className="flex gap-2">
              <Btn variant="ghost" fullWidth onClick={() => setRejectModal(null)}>Cancel</Btn>
              <Btn
                variant="danger"
                fullWidth
                disabled={!rejectNotes.trim() || reject.isPending}
                onClick={() => reject.mutate({ id: rejectModal.id, notes: rejectNotes })}
              >
                {reject.isPending ? 'Rejecting…' : 'Reject'}
              </Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
