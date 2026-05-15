import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { useIdleTimeout } from './hooks/useIdleTimeout';
import DesktopShell from './components/DesktopShell';
import LoginScreen from './screens/LoginScreen';
import LocationScreen from './screens/LocationScreen';
import CaseListScreen from './screens/CaseListScreen';
import ActionScreen from './screens/ActionScreen';
import CaseReportForm from './screens/CaseReportForm';
import ArrestReportForm from './screens/ArrestReportForm';
import PropertyReportScreen from './screens/PropertyReportScreen';
import CollisionReportForm from './screens/CollisionReportForm';
import TowImpoundForm from './screens/TowImpoundForm';
import SupervisorQueue from './screens/SupervisorQueue';
import DeputyReportForm from './screens/DeputyReportForm';
import DigitalEvidenceFolder from './screens/DigitalEvidenceFolder';

function AuthLayout() {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <DesktopShell />;
}

export default function App() {
  useIdleTimeout();
  return (
    <Routes>
      <Route path="/login" element={<LoginScreen />} />
      <Route element={<AuthLayout />}>
        <Route path="/" element={<LocationScreen />} />
        <Route path="/cases" element={<CaseListScreen />} />
        <Route path="/cases/:caseId/action" element={<ActionScreen />} />
        <Route path="/reports/:reportId/case" element={<CaseReportForm />} />
        <Route path="/reports/:reportId/arrest" element={<ArrestReportForm />} />
        <Route path="/reports/:reportId/property" element={<PropertyReportScreen />} />
        <Route path="/reports/:reportId/collision" element={<CollisionReportForm />} />
        <Route path="/reports/:reportId/tow" element={<TowImpoundForm />} />
        <Route path="/reports/:reportId/deputy" element={<DeputyReportForm />} />
        <Route path="/reports/:reportId/digital" element={<DigitalEvidenceFolder />} />
        <Route path="/queue" element={<SupervisorQueue />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
