import React, { useState, useMemo, useEffect, useCallback } from 'react';
import ChickenPhoto from '../components/ChickenPhoto';

import {
  LayoutDashboard, Camera, Layers, Wind, History, Settings, Database,
  Bell, Cpu, BarChart3, Shield,
  WifiOff, User
} from 'lucide-react';

import AppShell from '../components/layout/AppShell';
import OverviewPanel from '../components/OverviewPanel';
import CameraPanel from '../components/CameraPanel';
import ClimatePanel from '../components/ClimatePanel';
import HistoryPanel from '../components/HistoryPanel';
import SettingsPanel from '../components/SettingsPanel';
import AdminPanel from '../components/AdminPanel';
import BirdsPanel from '../components/BirdsPanel';
import AlertsPanel from '../components/AlertsPanel';
import SmartOpsPanel from '../components/SmartOpsPanel';
import ManagementPanel from '../components/ManagementPanel';
import DevicesPanel from '../components/DevicesPanel';
import IoTBridgePanel from '../components/IoTBridgePanel';
import SystemPanel from '../components/SystemPanel';
import DigitalTwinPanel from '../components/DigitalTwinPanel';
import CamerasManager from '../components/CamerasManager';
import ProfilePanel from '../components/ProfilePanel';
import RulesPanel from '../components/RulesPanel';
import BatchPassport from '../components/BatchPassport';
import { getBaseUrl } from '../utils/config';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';

export default function Dashboard({ token, role, serverIP, prefs, onSavePrefs, onSaveServer, onLogout }) {
  const [tab, setTab] = useState(() => {
    const hash = window.location.hash.replace('#', '');
    return hash || 'overview';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backendOnline, setBackendOnline] = useState(null);
  const [alertCount, setAlertCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [cameras, setCameras] = useState([]);
  const [activeCamera, setActiveCamera] = useState('');

  const baseUrl = getBaseUrl(serverIP);
  const canControlDevices = role === 'admin' || role === 'operator' || role === 'superadmin';

  // ── Sincronização de Rotas por Hash ──
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      setTab(hash || 'overview');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleTabChange = (newTab) => {
    if (window.location.hash !== `#${newTab}`) {
      window.location.hash = newTab;
    }
    setMobileMenuOpen(false);
  };

  // ── Monitor de Status do Servidor ──
  const checkHealth = useCallback(async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const response = await fetch(`${baseUrl}/api/status`, {
        signal: controller.signal,
        headers: { Authorization: `Bearer ${token}` }
      });
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = await response.json();
        setBackendOnline(true);
        if (data.active_camera && data.active_camera !== activeCamera) {
          setActiveCamera(data.active_camera);
        }
      } else {
        setBackendOnline(false);
      }
    } catch {
      setBackendOnline(false);
    }
  }, [baseUrl, token, activeCamera]);

  const fetchCameras = useCallback(async () => {
    try {
      const res = await fetch(`${baseUrl}/api/cameras`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCameras(data.items);
      }
    } catch (err) { console.error(err); }
  }, [baseUrl, token]);

  useEffect(() => {
    (async () => { fetchCameras(); })();
  }, [fetchCameras]);

  const switchCamera = async (camId) => {
    try {
      await fetch(`${baseUrl}/api/cameras/switch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ camera_id: camId })
      });
      setActiveCamera(camId);
      // Reload page to re-fetch all data components
      window.location.reload();
    } catch (e) {
      console.error("Erro ao trocar camera", e);
    }
  };

  useEffect(() => {
    (async () => { checkHealth(); })();
    const healthTimer = setInterval(checkHealth, 15000);
    return () => clearInterval(healthTimer);
  }, [checkHealth]);

  // ── Monitor de Contagem de Alertas ──
  const fetchAlertCount = useCallback(async () => {
    try {
      const response = await fetch(`${baseUrl}/api/alerts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setAlertCount(Array.isArray(data) ? data.length : 0);
      }
    } catch (err) { console.error(err); }
  }, [baseUrl, token]);

  useEffect(() => {
    (async () => { fetchAlertCount(); })();
    const alertsTimer = setInterval(fetchAlertCount, 20000);
    return () => clearInterval(alertsTimer);
  }, [fetchAlertCount]);

  // ── Badge de Pendentes (direto do Supabase) ──
  const fetchPendingCount = useCallback(async () => {
    if (role !== 'admin' && role !== 'superadmin') return;
    if (!isSupabaseConfigured) return;
    try {
      const { count } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'PENDING');
      const newCount = count || 0;
      if (newCount > pendingCount && pendingCount > 0) {
        import('sonner').then(({ toast }) => {
          toast.warning(`🔔 ${newCount - pendingCount} nova(s) solicitação(oes) aguardando aprovação!`, {
            duration: 8000,
            action: { label: 'Ver agora', onClick: () => handleTabChange('admin') }
          });
        });
      }
      setPendingCount(newCount);
    } catch { /* silencia */ }
  }, [role, pendingCount, handleTabChange]);

  useEffect(() => {
    setTimeout(() => { fetchPendingCount() }, 0);
    const t = setInterval(fetchPendingCount, 30000);
    return () => clearInterval(t);
  }, [fetchPendingCount]);

  // ── Definições de Permissões das Abas (RBAC) ──
  const tabs = useMemo(() => {
    const sections = [
      {
        title: 'Monitoramento',
        items: [
          { id: 'overview',  label: 'Visão Geral',        icon: LayoutDashboard },
          { id: 'camera',    label: 'Câmeras Ao Vivo',    icon: Camera },
          { id: 'digitaltwin', label: 'Gêmeo Digital 2D', icon: Layers },
          { id: 'birds',     label: 'Aves & Tracking',    icon: ChickenPhoto },
          { id: 'alerts',    label: 'Alertas',            icon: Bell, badge: alertCount, badgeLabel: 'alertas não lidos', badgeLabelSingular: 'alerta não lido' },
        ]
      },
      {
        title: 'Operações',
        items: [
          { id: 'climate',   label: 'Clima & IoT',        icon: Wind },
          { id: 'smartops',  label: 'Operações Smart',    icon: Cpu },
          { id: 'rules',     label: 'Motor de Regras',    icon: Settings },
          { id: 'management',label: 'Gestão Avançada',    icon: BarChart3 },
          { id: 'devices',   label: 'Dispositivos',       icon: Shield },
          { id: 'history',   label: 'Histórico',          icon: History },
        ]
      },
      {
        title: 'Administração',
        items: [
          { id: 'profile',   label: 'Meu Perfil',         icon: User },
          { id: 'settings',  label: 'Sistema & Conexão',  icon: Settings },
          { id: 'cameras',   label: 'Gerenciar Granjas',  icon: Camera },
          { id: 'admin',     label: 'Gerenciar Acessos',  icon: Database, badge: pendingCount, badgeLabel: 'solicitações pendentes', badgeLabelSingular: 'solicitação pendente' },
        ]
      },
    ];

    if (role === 'viewer') {
      const allow = new Set(['overview', 'camera', 'digitaltwin', 'birds', 'alerts', 'history']);
      return sections.map(s => ({ ...s, items: s.items.filter(t => allow.has(t.id)) })).filter(s => s.items.length > 0);
    }
    if (role === 'operator') {
      const allow = new Set(['overview', 'camera', 'digitaltwin', 'birds', 'alerts', 'climate', 'smartops', 'devices', 'history']);
      return sections.map(s => ({ ...s, items: s.items.filter(t => allow.has(t.id)) })).filter(s => s.items.length > 0);
    }
    if (role !== 'superadmin' && role !== 'admin') {
      return sections.map(s => ({ ...s, items: s.items.filter(t => t.id !== 'admin' && t.id !== 'settings' && t.id !== 'cameras') })).filter(s => s.items.length > 0);
    }
    return sections;
  }, [role, alertCount, pendingCount]);

  const currentTab = useMemo(() => {
    return tabs.flatMap(s => s.items).find(t => t.id === tab);
  }, [tabs, tab]);

  const activeCameraData = useMemo(() => {
    return cameras.find(c => c.camera_id === activeCamera) || null;
  }, [cameras, activeCamera]);

  const renderActivePanel = () => {
    switch (tab) {
      case 'overview':
        return <OverviewPanel token={token} serverIP={serverIP} prefs={prefs} cameras={cameras} activeCamera={activeCamera} onTabChange={handleTabChange} />;
      case 'camera':
        return <CameraPanel token={token} serverIP={serverIP} cameras={cameras} activeCamera={activeCamera} />;
      case 'digitaltwin':
        return <DigitalTwinPanel token={token} serverIP={serverIP} prefs={prefs} cameras={cameras} activeCamera={activeCamera} />;
      case 'birds':
        return <BirdsPanel token={token} serverIP={serverIP} prefs={prefs} cameras={cameras} activeCamera={activeCamera} />;
      case 'alerts':
        return <AlertsPanel token={token} serverIP={serverIP} prefs={prefs} cameras={cameras} activeCamera={activeCamera} />;
      case 'climate':
        return <ClimatePanel token={token} serverIP={serverIP} prefs={prefs} canControlDevices={canControlDevices} cameras={cameras} activeCamera={activeCamera} />;
      case 'smartops':
        return <SmartOpsPanel serverIP={serverIP} prefs={prefs} token={token} cameras={cameras} activeCamera={activeCamera} />;
      case 'rules':
        return <RulesPanel serverIP={serverIP} />;
      case 'management':
        return <ManagementPanel token={token} serverIP={serverIP} prefs={prefs} cameras={cameras} activeCamera={activeCamera} />;
      case 'devices':
        return (
          <>
            <DevicesPanel token={token} serverIP={serverIP} prefs={prefs} canControlDevices={canControlDevices} cameras={cameras} activeCamera={activeCamera} />
            {(role === 'admin' || role === 'superadmin') && (
              <IoTBridgePanel token={token} serverIP={serverIP} />
            )}
          </>
        );
      case 'history':
        return <HistoryPanel token={token} serverIP={serverIP} prefs={prefs} cameras={cameras} activeCamera={activeCamera} />;
      case 'settings':
        return <SettingsPanel serverIP={serverIP} token={token} prefs={prefs} onSavePrefs={onSavePrefs} onSaveServer={onSaveServer} />;
      case 'profile':
        return <ProfilePanel role={role} cameras={cameras} />;
      case 'cameras':
        return <CamerasManager serverIP={serverIP} token={token} />;
      case 'admin':
        return <AdminPanel serverIP={serverIP} token={token} role={role} />;
      case 'system':
        return <SystemPanel serverIP={serverIP} token={token} />;
      default:
        return <OverviewPanel token={token} serverIP={serverIP} prefs={prefs} cameras={cameras} activeCamera={activeCamera} />;
    }
  };

  return (
    <AppShell
      tabs={tabs}
      tab={tab}
      onTabChange={handleTabChange}
      role={role}
      onLogout={onLogout}
      mobileMenuOpen={mobileMenuOpen}
      onMobileMenuChange={setMobileMenuOpen}
      backendOnline={backendOnline}
      alertCount={alertCount}
      cameras={cameras}
      activeCamera={activeCamera}
      onSwitchCamera={switchCamera}
      currentTabLabel={currentTab?.label || 'Visão Geral'}
    >
      {/* Título da tela: o único <h1>, com o nome da aba atual */}
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight capitalize flex items-center gap-3">
            {currentTab && <currentTab.icon size={24} aria-hidden="true" className="text-emerald-400" />}
            {currentTab?.label || 'Dashboard'}
          </h1>
          <p className="text-slate-500 text-sm mt-1">Gerencie a produção em tempo real.</p>
        </div>
        {activeCameraData && (
          <div className="text-right hidden sm:block bg-slate-900/50 p-3 rounded-xl border border-slate-800/60 shadow-inner">
            <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1 flex items-center justify-end gap-1">
              <Database size={12} aria-hidden="true" /> Granja Atual
            </div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-400 font-bold">{activeCameraData.name}</span>
              <span className="text-slate-500 text-xs font-mono bg-slate-950 px-2 py-0.5 rounded">ID: {activeCameraData.camera_id}</span>
            </div>
          </div>
        )}
      </div>

      <div key={tab} className="tab-content-enter">
        {renderActivePanel()}
      </div>

      {/* ── Overlay de Conexão Perdida ── */}
      {backendOnline === false && (
        <div role="alert" className="fixed bottom-4 right-4 bg-rose-500/90 backdrop-blur-md text-white px-5 py-4 rounded-2xl shadow-2xl shadow-rose-500/20 flex items-center gap-4 z-50 animate-fade-in-up border border-rose-400">
          <div className="bg-white/20 p-2 rounded-full">
            <WifiOff size={24} aria-hidden="true" />
          </div>
          <div>
            <p className="font-bold text-base leading-tight">Servidor Offline</p>
            <p className="text-sm text-rose-100 mt-0.5">Tentando reconectar automaticamente...</p>
          </div>
        </div>
      )}
    </AppShell>
  );
}
