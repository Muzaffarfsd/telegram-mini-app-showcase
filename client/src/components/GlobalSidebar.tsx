import { useEdgeSwipeOpen } from '@/hooks/useEdgeSwipeOpen';
import { canonicalDemoShareId } from '@shared/demoShare';
import { addStudioToHome, openShortcuts, useHomeInstalled } from '../hooks/useShortcutPicker';
import { useState, useCallback, useEffect, useRef, forwardRef, memo, type CSSProperties, type MouseEvent } from "react";
import { ChevronRight, ArrowUpRight, Send, X } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { SiInstagram, SiTelegram, SiYoutube, SiTiktok } from "react-icons/si";
import UserAvatar from "./UserAvatar";
import { useLanguage } from "../contexts/LanguageContext";
import { isProfileRoute } from "../lib/profileRoutes";
import { BrandMark } from "./BrandMark";
import './GlobalTopbar.css';
import { hintRoute } from '@/lib/routeModules';
import { pauseBackgroundPrefetch } from "@/lib/interactionBudget";

interface GlobalSidebarProps {
  currentRoute: string;
  onNavigate: (section: string) => void;
  user?: { photo_url?: string; first_name?: string };
}

/* ====================================================================
   WEB4TG — global menu · light glass drawer
   ==================================================================== */

const drawerWidth = () => Math.min(370, window.innerWidth - 40);
const FONT = '"Google Sans App", "Inter", -apple-system, BlinkMacSystemFont, system-ui, sans-serif';

interface AnimatedHamburgerIconProps {
  isOpen: boolean;
  onClick: () => void;
  ariaLabel: string;
  testId: string;
}

const AnimatedHamburgerIcon = memo(forwardRef<HTMLButtonElement, AnimatedHamburgerIconProps>(
  ({ isOpen, onClick, ariaLabel, testId }, ref) => {
    return (
      <button
        ref={ref}
        onClick={() => onClick()}
        className={`hb-btn ${isOpen ? 'open' : ''}`}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        data-testid={testId}
      >
        {isOpen ? <X size={20} strokeWidth={2} aria-hidden="true" /> : <span className="hb-icon" aria-hidden="true">
          <span className="hb-line l1" />
          <span className="hb-line l2" />
          <span className="hb-line l3" />
        </span>}
      </button>
    );
  }
));
AnimatedHamburgerIcon.displayName = 'AnimatedHamburgerIcon';

export default function GlobalSidebar({ currentRoute, onNavigate, user }: GlobalSidebarProps) {
  useTheme();
  const { t, language } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const focusFrame = useRef<number | null>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const firstFocusableRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number>(0);
  const touchCurrentX = useRef<number>(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [swipeOpenOffset, setSwipeOpenOffset] = useState(0);
  useEffect(() => {
    try {
      const tg = (window as any).Telegram?.WebApp;
      if (tg?.SecondaryButton) tg.SecondaryButton.setText(t('actions.share'));
    } catch (e) {}
  }, [language, t]);

  const menuItems = [
    { label: t('sidebar.home'), section: '', routes: ['showcase'] },
    { label: t('sidebar.businessApps'), section: 'projects', routes: ['projects'] },
    { label: t('sidebar.aiForBusiness'), section: 'ai-process', routes: ['aiProcess', 'aiAgent'] },
    { label: t('sidebar.aboutStudio'), section: 'about', routes: ['about'] },
    { label: t('sidebar.orderProject'), section: 'constructor', routes: ['constructor', 'checkout'] },
    { label: language === 'ru' ? 'Договор' : 'Agreement', section: 'contract', routes: ['contract'] },
  ];

  const stages = [t('sidebar.brief'), t('sidebar.design'), t('sidebar.code'), t('sidebar.launch')];
  const activeStage = 1;

  // openExternal: route http(s) URL through the OS so iOS/Android Universal
  // Links / App Links open the native app (TikTok, YouTube, Instagram...) instead
  // of Telegram's in-app browser.  Falls back to a normal new-tab open elsewhere.
  const openExternal = useCallback((url: string) => {
    try {
      const tg = (window as any).Telegram?.WebApp;
      if (tg?.openLink) { tg.openLink(url, { try_instant_view: false }); return; }
    } catch (e) {}
    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const socialLinks = [
    { icon: SiTelegram, label: t('sidebar.telegramChannel'), url: 'https://t.me/web4_tg' },
    { icon: SiInstagram, label: 'Instagram', url: 'https://instagram.com/web4tg' },
    { icon: SiTiktok, label: 'TikTok', url: 'https://tiktok.com/@web4tg' },
    { icon: SiYoutube, label: 'YouTube', url: 'https://www.youtube.com/channel/UCnI08ZJJAB6CpEW5nLH5J5Q' },
    { icon: Send, label: t('sidebar.consultation'), url: 'https://t.me/web4tgs' },
  ];

  const triggerHaptic = useCallback((type: 'light' | 'medium' | 'heavy' = 'light') => {
    try {
      const tg = (window as any).Telegram?.WebApp;
      if (tg?.HapticFeedback) {
        if (type === 'light') tg.HapticFeedback.impactOccurred('light');
        else if (type === 'medium') tg.HapticFeedback.impactOccurred('medium');
        else tg.HapticFeedback.impactOccurred('heavy');
      }
    } catch (e) {}
  }, []);

  const openSidebar = useCallback(() => {
    if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
    pauseBackgroundPrefetch(400);
    setSidebarOpen(true);
    triggerHaptic('medium');
    focusFrame.current = requestAnimationFrame(() => {
      focusFrame.current = null;
      firstFocusableRef.current?.focus({ preventScroll: true });
    });
  }, [triggerHaptic]);

  const closeSidebar = useCallback((restoreFocus = true) => {
    if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
    focusFrame.current = null;
    pauseBackgroundPrefetch(400);
    setSidebarOpen(false);
    setSwipeOffset(0);
    triggerHaptic('light');
    if (restoreFocus) focusFrame.current = requestAnimationFrame(() => {
      focusFrame.current = null;
      triggerButtonRef.current?.focus({ preventScroll: true });
    });
  }, [triggerHaptic]);

  useEffect(() => () => {
    if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sidebarOpen) closeSidebar();
    };
    if (sidebarOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarOpen, closeSidebar]);

  // The full-screen overlay consumes touch input. Prevent wheel scrolling on
  // it without changing body styles, which invalidates layout for the page.
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const preventWheel = (event: WheelEvent) => event.preventDefault();
    overlay.addEventListener('wheel', preventWheel, { passive: false });
    return () => overlay.removeEventListener('wheel', preventWheel);
  }, []);

  useEffect(() => {
    if (!sidebarOpen || !sidebarRef.current) return;
    const sidebar = sidebarRef.current;
    const focusable = sidebar.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0] as HTMLElement;
    const last = focusable[focusable.length - 1] as HTMLElement;
    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last?.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    sidebar.addEventListener('keydown', handleTab);
    return () => sidebar.removeEventListener('keydown', handleTab);
  }, [sidebarOpen]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchCurrentX.current = e.touches[0].clientX;
  }, []);
  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchCurrentX.current = e.touches[0].clientX;
    const diff = touchStartX.current - touchCurrentX.current;
    if (diff > 0) setSwipeOffset(Math.min(diff, 380));
  }, []);
  const handleTouchEnd = useCallback(() => {
    const diff = touchStartX.current - touchCurrentX.current;
    if (diff > 100) closeSidebar();
    else setSwipeOffset(0);
    touchStartX.current = 0;
    touchCurrentX.current = 0;
  }, [closeSidebar]);

  useEdgeSwipeOpen({
    enabled: !sidebarOpen,
    edge: 25,
    width: drawerWidth,
    onOpen: openSidebar,
    onProgress: setSwipeOpenOffset,
  });

  const isActive = (routes: string[]) => routes.includes(currentRoute);
  const isProfileActive = isProfileRoute(currentRoute);

  const handleNavClick = useCallback((section: string) => {
    closeSidebar(false);
    onNavigate(section);
  }, [onNavigate, closeSidebar]);

  const installed = useHomeInstalled();
  const activeId = canonicalDemoShareId(window.location.hash.match(/^#\/demos\/([^/?#]+)\/app(?:[/?#]|$)/)?.[1] || '');
  const handleAddToHome = () => {
    closeSidebar(false);
    if (activeId) openShortcuts(activeId);
    else addStudioToHome();
  };

  const handleDiscuss = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    closeSidebar();
    // Preserve the native link for modified clicks and browser / older Telegram
    // fallback. Calling Telegram directly keeps the chat inside the native app.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    try {
      const openTelegramLink = window.Telegram?.WebApp?.openTelegramLink;
      if (typeof openTelegramLink === 'function') {
        window.Telegram!.WebApp!.openTelegramLink('https://t.me/web4tgs');
        event.preventDefault();
      }
    } catch { /* The anchor remains usable if the native API rejects the link. */ }
  }, [closeSidebar]);

  return (
    <>
      <style>{`
        /* ── hamburger ── */
        .hb-btn{
          width:44px;height:44px;display:flex;align-items:center;justify-content:center;
          border-radius:11px;background:rgba(255,255,255,0.06);
          border:1px solid rgba(255,255,255,0.11);cursor:pointer;
          -webkit-tap-highlight-color:transparent;position:relative;
          transition:transform .24s cubic-bezier(.34,1.5,.64,1),background .2s,border-color .2s;
        }
        .hb-btn:active{transform:scale(.9);}
        .hb-icon{width:14px;height:9px;position:relative;display:flex;flex-direction:column;
          justify-content:space-between;align-items:flex-start;}
        .hb-line{display:block;height:1.6px;border-radius:2px;background:#fff;
          transition:transform .34s cubic-bezier(.68,-0.5,.27,1.5),opacity .2s,width .24s,background .2s;
          transform-origin:center;}
        .hb-line.l1{width:100%;} .hb-line.l2{width:62%;} .hb-line.l3{width:100%;}
        html.light .hb-btn{background:rgba(0,0,0,0.05);border-color:rgba(0,0,0,0.1);}
        html.light .hb-line{background:#16181c;}
        @media (hover:hover){
          .hb-btn:hover{background:rgba(255,255,255,0.1);}
          html.light .hb-btn:hover{background:rgba(0,0,0,0.08);}
          .hb-btn:hover .hb-line.l2{width:100%;}
        }

        /* ── overlay + panel ── */
        .w4m-overlay{
          position:fixed;inset:0;z-index:100000;background:rgba(30,32,38,0.19);
          opacity:0;pointer-events:none;
          transition:opacity .26s cubic-bezier(.4,0,.2,1);
          transition-duration:.26s!important;
          touch-action:none;
        }
        .w4m-overlay.open{opacity:1;pointer-events:auto;}
        .w4m-panel{
          position:fixed;top:0;left:0;height:100%;max-height:var(--projects-viewport,100dvh);z-index:100001;
          width:min(372px,calc(100vw - 38px));
          background:#fff;
          border-right:1px solid rgba(255,255,255,0.75);
          border-radius:0 26px 26px 0;
          color:#252529;font-family:${FONT};
          /* Keep the off-screen layer painted and inert so opening needs no
             first-frame subtree reveal. A closed layer casts no stray shadow. */
          box-shadow:none;
          display:flex;flex-direction:column;
          overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;
          transform:var(--panel-transform,translate3d(-100%,0,0));
          /* A solid, near-opaque panel keeps the same light surface without
             re-blurring the entire page on every frame of the slide. */
          transition:transform .28s cubic-bezier(.4,0,.2,1);
          transition-duration:.28s!important;
          will-change:transform;
          /* Isolate layout/paint so the rest of the page doesn't get re-painted
             while the panel slides in/out. */
          contain:layout paint;
        }
        .w4m-panel.open,.w4m-panel.peeking{
          transition:transform .28s cubic-bezier(.2,.7,.25,1);
          box-shadow:18px 0 55px rgba(34,37,46,0.16);
        }
        .w4m-panel::-webkit-scrollbar{display:none;}
        .w4m-panel{scrollbar-width:none;}
        .w4m-panel > div{flex:none;}
        .w4m-footer{
          margin-top:auto;padding:20px 24px max(12px,env(safe-area-inset-bottom,0px),var(--sab,0px),var(--csab,0px),var(--projects-safe-bottom,0px));
          background:inherit;
        }
        .w4m-footer-links{display:flex;align-items:center;justify-content:space-between;gap:2px;margin-top:12px;}
        .w4m-panel,.w4m-panel button,.w4m-panel span,.w4m-panel a{font-family:${FONT}!important;font-optical-sizing:none;}
        .w4m-panel [data-testid="button-nav-profile"] > div{background-color:rgba(70,72,80,0.06);}
        .w4m-panel [data-testid="button-nav-profile"] > div svg{color:#6f7178;}

        /* ── nav row ── */
        .w4m-row{
          display:flex;align-items:center;width:100%;
          padding:17px 4px;background:transparent;border:none;cursor:pointer;
          border-top:1px solid rgba(40,40,48,0.09);
          text-align:left;-webkit-tap-highlight-color:transparent;
          transition:background-color .18s ease;
        }
        .w4m-row:active{background-color:rgba(40,40,48,0.04);}

        /* ── controls ── */
        .w4m-tap{transition:transform .16s cubic-bezier(.22,1,.36,1),background-color .18s ease;-webkit-tap-highlight-color:transparent;}
        .w4m-tap:active{transform:scale(.97);}
        .w4m-cta{
          display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:52px;
          border-radius:999px;background:transparent;border:1px solid #d6d6d6;cursor:pointer;
          transition:transform .18s cubic-bezier(.22,1,.36,1);-webkit-tap-highlight-color:transparent;text-decoration:none;
        }
        .w4m-cta:active{transform:scale(.975);}
        .w4m-soc{
          width:44px;height:44px;display:flex;align-items:center;justify-content:center;
          border-radius:14px;background:transparent;
          border:0;cursor:pointer;
          transition:transform .2s cubic-bezier(.34,1.5,.64,1),background-color .18s ease;
          -webkit-tap-highlight-color:transparent;
        }
        .w4m-soc:active{transform:scale(.92);}
        .w4m-row:focus-visible,.w4m-tap:focus-visible,.w4m-cta:focus-visible,
        .w4m-soc:focus-visible,.hb-btn:focus-visible{outline:2px solid #555;outline-offset:3px;}
        .w4m-panel button.hb-btn.open{background:#111;color:#fff;border:0;border-radius:50%;}

        /* ── top bar ── */
        .w4-topbar .profile-brand{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transform:none!important;pointer-events:none;}

        @media (prefers-reduced-motion:reduce){
          .hb-btn,.hb-line,.w4m-overlay,.w4m-panel,.w4m-row,.w4m-cta,.w4m-soc,.w4m-tap{
            transition-duration:.01ms!important;
          }
          .w4m-panel,.w4m-overlay{transition-delay:0s!important;}
          .w4m-panel{transform:var(--panel-transform,translate3d(-100%,0,0))!important;}
        }
      `}</style>

      {/* overlay */}
      <div
        ref={overlayRef}
        className={`w4m-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => closeSidebar()}
        aria-hidden="true"
        style={{
          // Keep the detached overlay out of document flow before its CSS is applied.
          position: 'fixed',
          inset: 0,
          opacity: sidebarOpen ? 1 : swipeOpenOffset > 0 ? swipeOpenOffset / 370 : 0,
          pointerEvents: sidebarOpen ? 'auto' : swipeOpenOffset > 0 ? 'auto' : 'none',
        }}
      />

      {/* panel */}
      <div
        ref={sidebarRef}
        className={`w4m-panel ${sidebarOpen ? 'open' : swipeOpenOffset > 0 ? 'peeking' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('sidebar.navigation')}
        aria-hidden={!sidebarOpen}
        inert={!sidebarOpen}
        style={{
          // WebKit can render the panel before the style tag is applied on a cold load.
          // These critical properties prevent it from shifting the scrolling page.
          position: 'fixed',
          top: 0,
          left: 0,
          transform: 'var(--panel-transform, translate3d(-100%,0,0))',
          pointerEvents: sidebarOpen || swipeOpenOffset > 0 ? 'auto' : 'none',
          '--panel-transform': sidebarOpen
            ? `translateX(${-swipeOffset}px)`
            : swipeOpenOffset > 0
              ? `translateX(calc(-100% + ${swipeOpenOffset}px))`
              : 'translateX(-100%)',
          transition: swipeOpenOffset > 0 ? 'none' : undefined,
        } as CSSProperties}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div style={{ padding: 'calc(max(env(safe-area-inset-top, 0px), var(--csat, 0px)) + 18px) 24px 0' }}>
          {/* close */}
          <div className="flex items-center justify-end">
            <AnimatedHamburgerIcon ref={firstFocusableRef} isOpen={true} onClick={closeSidebar} ariaLabel={t('sidebar.closeMenu')} testId="button-menu-close" />
          </div>

          {/* profile */}
          <button
            onClick={() => handleNavClick('profile')}
            className="w4m-tap flex items-center"
            data-testid="button-nav-profile"
            style={{
              width: '100%', gap: 13, marginTop: 8, padding: '14px 4px',
              borderBottom: '1px solid rgba(40,40,48,0.09)', background: 'transparent',
              border: 'none', borderBottomWidth: 1, borderBottomStyle: 'solid',
              borderBottomColor: 'rgba(40,40,48,0.09)', textAlign: 'left', cursor: 'pointer',
            }}
          >
            <UserAvatar photoUrl={user?.photo_url} firstName={user?.first_name} size="md" />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{
                display: 'block', fontFamily: FONT, fontSize: '1rem', fontWeight: 600, color: '#252529',
                letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{user?.first_name || t('sidebar.guest')}</span>
              <span style={{ display: 'block', fontFamily: FONT, fontSize: '0.8rem', fontWeight: 500, color: '#6b6c73', marginTop: 2 }}>
                {t('sidebar.myProfile')}
              </span>
            </span>
            <ChevronRight size={17} color={isProfileActive ? '#34343a' : '#92939a'} />
          </button>

          {/* project status */}
          <div style={{ marginTop: 24 }}>
            <div style={{ fontFamily: FONT, fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#74757d' }}>
              {t('sidebar.projectStatus')}
            </div>
            <div className="flex items-baseline justify-between" style={{ marginTop: 11 }}>
              <span style={{ fontFamily: FONT, fontSize: '0.95rem', fontWeight: 600, color: '#252529', letterSpacing: '-0.01em' }}>
                {stages[activeStage - 1]}
              </span>
              <span style={{ fontFamily: FONT, fontSize: '0.8rem', fontWeight: 500, color: '#6b6c73', fontVariantNumeric: 'tabular-nums' }}>
                {language === 'ru' ? `Этап ${activeStage} из 4` : `Step ${activeStage} of 4`}
              </span>
            </div>
            <div style={{ marginTop: 10, height: 3, borderRadius: 999, background: 'rgba(40,40,48,0.1)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${(activeStage / 4) * 100}%`, background: '#5b5d64', borderRadius: 999 }} />
            </div>
          </div>

          {/* navigation */}
          <div style={{ marginTop: 28 }}>
            <div style={{ fontFamily: FONT, fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#74757d', marginBottom: 4 }}>
              {t('sidebar.navigation')}
            </div>
            <div>
              <button type="button" className="w4m-row" onClick={handleAddToHome}
                aria-haspopup={activeId ? "dialog" : undefined} disabled={!activeId && installed} data-testid="menu-add-home">
                <span style={{ flex: 1, fontSize: '1.0625rem', fontWeight: 500, letterSpacing: '-0.015em', color: '#404047' }}>
                  {activeId ? t('profilePage.addToHomeScreen') : installed
                    ? (language === 'ru' ? 'WEB4TG уже на экране' : 'WEB4TG is on your Home Screen')
                    : (language === 'ru' ? 'WEB4TG на главный экран' : 'Add WEB4TG to Home Screen')}
                </span>
                <ChevronRight size={17} color="#a2a2a8" style={{ flexShrink: 0 }} />
              </button>
              {!activeId && <button type="button" className="w4m-row" aria-haspopup="dialog" data-testid="menu-business-shortcuts"
                onClick={() => { closeSidebar(false); openShortcuts(); }}>
                <span style={{ flex: 1, fontSize: '1.0625rem', fontWeight: 500, letterSpacing: '-0.015em', color: '#404047' }}>
                  {language === 'ru' ? 'Ярлыки бизнес-приложений' : 'Business app shortcuts'}
                </span>
                <ChevronRight size={17} color="#a2a2a8" style={{ flexShrink: 0 }} />
              </button>}
              {menuItems.map((item) => {
                const active = isActive(item.routes);
                return (
                  <button
                    key={item.section || 'home'}
                    onPointerDown={() => hintRoute('/' + item.section)}
                    onPointerEnter={event => { if (event.pointerType === 'mouse') hintRoute('/' + item.section); }}
                    onFocus={event => { if (event.currentTarget.matches(':focus-visible')) hintRoute('/' + item.section); }}
                    onClick={() => handleNavClick(item.section)}
                    className="w4m-row"
                    data-testid={`button-nav-${item.section || 'home'}`}
                  >
                    <span style={{
                      flex: 1, minWidth: 0, fontFamily: FONT, fontSize: '1.0625rem',
                      fontWeight: active ? 600 : 500, letterSpacing: '-0.015em',
                      color: active ? '#18181b' : '#404047',
                    }}>{item.label}</span>
                    <ChevronRight size={17} color={active ? '#34343a' : '#a2a2a8'} style={{ flexShrink: 0 }} />
                  </button>
                );
              })}
              <div style={{ borderTop: '1px solid rgba(40,40,48,0.09)' }} />
            </div>
          </div>
        </div>

        {/* bottom */}
        <div className="w4m-footer">
          <a href="https://t.me/web4tgs" target="_blank" rel="noopener noreferrer" onClick={handleDiscuss} className="w4m-cta" data-testid="button-discuss-project">
            <span style={{ fontFamily: FONT, fontSize: '0.95rem', fontWeight: 700, color: '#28282d', letterSpacing: '-0.01em' }}>
              {language === 'ru' ? 'Обсудить проект' : 'Discuss a project'}
            </span>
            <ArrowUpRight size={17} color="#28282d" strokeWidth={2.6} />
          </a>
          <div className="w4m-footer-links">
            {socialLinks.map((s) => (
              <a key={s.label} href={s.url}
                onClick={(e) => { e.preventDefault(); openExternal(s.url); }}
                target="_blank" rel="noopener noreferrer"
                className="w4m-soc" aria-label={s.label}
                data-testid={`link-social-${s.label.toLowerCase().replace(/\s+/g, '-')}`}>
                <s.icon size={17} color="#686a72" aria-hidden="true" focusable={false} />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* top bar */}
      <div className={`w4-topbar ${isProfileActive ? 'profile-topbar' : currentRoute === 'constructor' ? 'order-topbar' : currentRoute === 'aiProcess' || currentRoute === 'aiAgent' ? 'consultant-topbar' : ''}`}>
        <div className="max-w-md mx-auto px-5 pt-6 pb-1 flex items-end justify-between gap-4" style={{ position: 'relative' }}>
          <div className="w-[64px]">
            <AnimatedHamburgerIcon
              ref={triggerButtonRef}
              isOpen={false}
              onClick={() => (sidebarOpen ? closeSidebar() : openSidebar())}
              ariaLabel={sidebarOpen ? t('sidebar.closeMenu') : t('sidebar.openMenu')}
              testId="button-hamburger"
            />
          </div>
          <div className="profile-brand absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <BrandMark />
          </div>
          <div className="w-[64px]" aria-hidden="true" />
        </div>
      </div>
    </>
  );
}
