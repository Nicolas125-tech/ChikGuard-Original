import React, { useEffect } from 'react';
import { LogOut, Bell, Menu, X, ChevronRight } from 'lucide-react';
import Clock from './Clock';

// ── Marca do produto (cabeçalho da sidebar, desktop e mobile) ──────────────
function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="bg-emerald-500/10 p-1.5 rounded-xl border border-emerald-500/20 w-9 h-9 flex items-center justify-center shadow-inner">
        <img src="/logo.jpeg" alt="ChikGuard" className="w-6 h-6 object-contain drop-shadow-md" />
      </div>
      <span className="text-lg font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">
        ChikGuard
      </span>
    </div>
  );
}

// ── Navegação da sidebar ────────────────────────────────────────────────────
// Uma única implementação, compartilhada entre a sidebar fixa do desktop e
// o drawer mobile. Mantém as 3 seções e o RBAC exatamente como definidos
// pelo Dashboard; o item ativo tem indicador à esquerda + fundo.
const SidebarNav = React.memo(function SidebarNav({ tabs, tab, onTabChange, role, onLogout }) {
  return (
    <>
      <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {tabs.map((section, si) => (
          <div key={si} className={si > 0 ? 'mt-6' : ''}>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em] px-3 mb-2">
              {section.title}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              // A contagem do badge é anunciada no nome acessível do botão
              // (um <span> com aria-label não seria lido pelo leitor de tela).
              const badgeText = item.badge > 0 && item.badgeLabel
                ? `${item.badge} ${item.badge === 1 && item.badgeLabelSingular ? item.badgeLabelSingular : item.badgeLabel}`
                : null;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={badgeText ? `${item.label}, ${badgeText}` : undefined}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors duration-200 group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${
                    isActive
                      ? 'bg-emerald-500/12 text-emerald-400 shadow-sm shadow-emerald-500/5'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  <Icon
                    size={17}
                    aria-hidden="true"
                    className={`transition-colors ${isActive ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-400'}`}
                  />
                  <span className="flex-1 min-w-0 truncate">{item.label}</span>
                  {item.badge > 0 && (
                    <span aria-hidden="true" className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-tight animate-pulse-glow shadow-md shadow-rose-500/20 tabular-nums">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span aria-hidden="true" className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-emerald-400 rounded-r-full" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800/60">
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-xs font-bold text-white uppercase shadow-md">
            {role[0]}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-slate-200 uppercase truncate">{role}</span>
            <span className="text-[10px] text-slate-500 truncate">
              {localStorage.getItem('cg_username') || 'Sistema'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full bg-red-500/8 hover:bg-red-500/15 text-red-400 font-medium px-3 py-2.5 rounded-xl transition-colors border border-transparent hover:border-red-500/20 flex justify-center items-center gap-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
        >
          <LogOut size={15} aria-hidden="true" /><span>Desconectar</span>
        </button>
      </div>
    </>
  );
});

// ── Cabeçalho sticky ────────────────────────────────────────────────────────
function AppHeader({ currentTabLabel, cameras, activeCamera, onSwitchCamera, backendOnline, alertCount, onTabChange, onOpenMobileMenu, onLogout }) {
  const bellLabel = alertCount > 0
    ? `Ver alertas, ${alertCount} ${alertCount === 1 ? 'alerta não lido' : 'alertas não lidos'}`
    : 'Ver alertas';

  return (
    <header className="glass-header px-4 md:px-6 py-3 flex justify-between items-center z-30 sticky top-0 shrink-0 shadow-lg shadow-black/20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors border border-slate-800 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 focus:outline-none"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 text-sm min-w-0">
          <ol className="flex items-center gap-2 min-w-0">
            <li className="text-slate-500 font-medium shrink-0">Dashboard</li>
            <li aria-hidden="true" className="shrink-0">
              <ChevronRight size={14} className="text-slate-600" />
            </li>
            <li aria-current="page" className="text-white font-semibold truncate">{currentTabLabel}</li>
          </ol>
        </nav>
        <span className="sm:hidden text-base font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">ChikGuard</span>
      </div>

      <div className="flex items-center gap-3">
        {cameras.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="seletor-granja" className="hidden lg:inline text-xs text-slate-500 font-medium">Granja:</label>
            <select
              id="seletor-granja"
              value={activeCamera}
              onChange={(e) => onSwitchCamera(e.target.value)}
              className="bg-slate-800 text-slate-200 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer"
            >
              {cameras.map(c => (
                <option key={c.camera_id} value={c.camera_id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

        <div role="status" className="hidden sm:flex items-center gap-2 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700/50 text-xs">
          <div aria-hidden="true" className={`status-dot ${backendOnline ? 'online' : backendOnline === false ? 'offline' : ''}`} />
          <span className={`font-medium ${backendOnline ? 'text-emerald-400' : backendOnline === false ? 'text-red-400' : 'text-slate-500'}`}>
            {backendOnline ? 'Online' : backendOnline === false ? 'Offline' : 'Verificando...'}
          </span>
        </div>

        <Clock />

        <button
          type="button"
          aria-label={bellLabel}
          onClick={() => onTabChange('alerts')}
          className="relative p-2 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors border border-slate-800/50 hover:border-slate-700 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 focus:outline-none"
        >
          <Bell size={18} aria-hidden="true" />
          {alertCount > 0 && (
            <span aria-hidden="true" className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center shadow-md tabular-nums">
              {alertCount > 9 ? '9+' : alertCount}
            </span>
          )}
        </button>

        <button type="button" aria-label="Sair" onClick={onLogout} className="md:hidden p-2 border border-slate-800 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 focus:outline-none">
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

// ── Shell do Dashboard ──────────────────────────────────────────────────────
// Sidebar compartilhada (desktop fixa + drawer mobile), cabeçalho sticky e
// <main id="conteudo"> com skip link. O conteúdo da página (título <h1> da
// aba atual + painel ativo) vem via children, a partir do Dashboard.
export default function AppShell({
  tabs,
  tab,
  onTabChange,
  role,
  onLogout,
  mobileMenuOpen,
  onMobileMenuChange,
  backendOnline,
  alertCount,
  cameras,
  activeCamera,
  onSwitchCamera,
  currentTabLabel,
  children,
}) {
  // Fecha o drawer mobile com Escape.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onMobileMenuChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, onMobileMenuChange]);

  const closeMobileMenu = () => onMobileMenuChange(false);

  return (
    <div className="min-h-screen bg-premium-glow text-slate-300 flex overflow-hidden">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-emerald-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-semibold focus:outline-none"
      >
        Pular para o conteúdo
      </a>

      {/* Sidebar fixa (desktop) */}
      <aside className="w-60 flex-col z-40 relative hidden md:flex shrink-0 glass-panel shadow-2xl">
        <div className="p-5 border-b border-slate-800/60">
          <BrandMark />
        </div>
        <SidebarNav tabs={tabs} tab={tab} onTabChange={onTabChange} role={role} onLogout={onLogout} />
      </aside>

      {/* Drawer mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={closeMobileMenu}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-default"
          />
          <aside aria-label="Menu de navegação" className="absolute left-0 top-0 bottom-0 w-72 bg-slate-900 border-r border-slate-800 flex flex-col animate-slide-in-left shadow-2xl overscroll-contain">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <BrandMark />
              <button
                type="button"
                aria-label="Fechar menu"
                onClick={closeMobileMenu}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 focus:outline-none"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <SidebarNav tabs={tabs} tab={tab} onTabChange={onTabChange} role={role} onLogout={onLogout} />
          </aside>
        </div>
      )}

      <main id="conteudo" tabIndex={-1} className="flex-1 flex flex-col h-screen relative overflow-hidden">
        <AppHeader
          currentTabLabel={currentTabLabel}
          cameras={cameras}
          activeCamera={activeCamera}
          onSwitchCamera={onSwitchCamera}
          backendOnline={backendOnline}
          alertCount={alertCount}
          onTabChange={onTabChange}
          onOpenMobileMenu={() => onMobileMenuChange(true)}
          onLogout={onLogout}
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
