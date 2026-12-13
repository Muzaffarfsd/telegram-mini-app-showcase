import { memo, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronRight, Copy, Plus, Share2, Users } from 'lucide-react';
import { useTelegram } from '../hooks/useTelegram';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from '@/hooks/useTheme';
import { useLanguage } from '../contexts/LanguageContext';
import { ProfileProjectsSkeleton } from './ProfileSkeleton';
import { ProfileGlyph } from './ProfileIcons';
import { referralCodeFromStart } from '../lib/profileRequest';
import projectsArtwork from '../assets/profile/projects-v7.webp';
import inviteArtwork from '../assets/profile/invite-v6.webp';
import rewardsArtwork from '../assets/profile/rewards-v7.webp';
import tasksArtwork from '../assets/profile/tasks-v6.webp';
import themeArtwork from '../assets/profile/theme-v5.webp';
import homeArtwork from '../assets/profile/home-shortcut-v7.webp';
import homeBrandMark from '../assets/brand/header-symbol-mask-v1.webp';
import languageArtwork from '../assets/profile/language-v5.webp';
import contactArtwork from '../assets/profile/contact-v6.webp';
import helpArtwork from '../assets/profile/help-v7.webp';
import reviewArtwork from '../assets/profile/review-v5.webp';
import './ProfilePage.css';
import './ProfileExperience.css';
import { ProfileJourney, type JourneyProps } from './ProfileJourney';
import { profileEvent, telegramRequest } from './profileSales';
import { openContact } from './homeScenarios';
import telegram from '../assets/telegram-logo.svg';

type Project = {
  id: string | number;
  name: string;
  status: string;
  progress?: number;
  createdAt?: string;
  updatedAt?: string;
};

function ProfileArtwork({
  src,
  className,
  lazy = false,
}: {
  src: string;
  className?: string;
  lazy?: boolean;
}) {
  return (
    <img
      className={className}
      src={src}
      alt=""
      width="480"
      height="440"
      loading={lazy ? 'lazy' : 'eager'}
      onError={(event) => {
        event.currentTarget.style.visibility = 'hidden';
      }}
    />
  );
}

function projectStatus(project: Project, ru: boolean) {
  const englishStatuses: Record<string, string> = {
    Заявка: 'Request',
    Готово: 'Ready',
    Завершен: 'Completed',
    'В разработке': 'In progress',
    Разработка: 'In progress',
    Планирование: 'Planning',
    Оплачено: 'Paid',
  };
  return (ru ? project.status : englishStatuses[project.status] || project.status) ||
    (ru ? 'Статус не указан' : 'Status unavailable');
}

function ProjectRow({ project, ru }: { project: Project; ru: boolean }) {
  const progress =
    typeof project.progress === 'number' && Number.isFinite(project.progress)
      ? Math.max(0, Math.min(100, project.progress))
      : null;
  const date = project.updatedAt || project.createdAt;
  const parsedDate = date ? new Date(date) : null;
  const formattedDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? new Intl.DateTimeFormat(ru ? 'ru-RU' : 'en', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(parsedDate)
      : null;
  const status = projectStatus(project, ru);
  return (
    <details className="profile-project-detail">
      <summary className="profile-project">
        <span className="profile-row-icon profile-icon-folder">
          <ProfileGlyph name="folder" />
        </span>
        <span className="profile-row-copy">
          <strong>{project.name}</strong>
          <small>
            {status}
            {progress !== null ? ` · ${progress}%` : ''}
          </small>
        </span>
        <ChevronRight className="profile-project-chevron" size={17} aria-hidden="true" />
      </summary>
      <div className="profile-project-expanded">
        <div className="profile-project-meta">
          <span>{ru ? 'Статус' : 'Status'}</span>
          <strong>{status}</strong>
        </div>
        {progress !== null && (
          <>
            <div className="profile-project-meta">
              <span>{ru ? 'Готовность' : 'Progress'}</span>
              <strong>{progress}%</strong>
            </div>
            <progress
              className="profile-progress"
              value={progress}
              max={100}
              aria-label={ru ? `Готовность: ${progress}%` : `Progress: ${progress}%`}
            />
          </>
        )}
        {formattedDate && (
          <div className="profile-project-meta">
            <span>{project.updatedAt ? (ru ? 'Обновлён' : 'Updated') : ru ? 'Создан' : 'Created'}</span>
            <strong>{formattedDate}</strong>
          </div>
        )}
      </div>
    </details>
  );
}

function ProfilePage({ onNavigate, onOpenDemo, active }: JourneyProps) {
  const {
    user,
    initData,
    webApp,
    homeScreen,
    shareApp,
    inviteFriend,
    hapticFeedback,
    openTelegramLink,
  } = useTelegram();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const { t, language, setLanguage } = useLanguage();
  const ru = language === 'ru';
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(!!user?.id);
  const [projectsError, setProjectsError] = useState<'auth' | 'unavailable' | null>(null);
  const [projectsReload, setProjectsReload] = useState(0);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralLoading, setReferralLoading] = useState(false);
  const [referralError, setReferralError] = useState<'missing' | 'unavailable' | null>(null);
  const [referralReload, setReferralReload] = useState(0);
  const [referralInitializing, setReferralInitializing] = useState(false);
  const referralInitializingRef = useRef(false);
  const [friendCode, setFriendCode] = useState('');
  const [friendCodeOpen, setFriendCodeOpen] = useState(false);
  const appliedStartRef = useRef(false);
  const [codeError, setCodeError] = useState('');
  const [applying, setApplying] = useState(false);
  const applyingRef = useRef(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [iconArtReady, setIconArtReady] = useState(false);
  const name = user
    ? `${user.first_name}${user.last_name ? ` ${user.last_name}` : ''}`
    : t('profilePage.user');
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  const benefits = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (appliedStartRef.current) return;
    const suggested = referralCodeFromStart(initData);
    if (suggested) {
      appliedStartRef.current = true;
      if (benefits.current) benefits.current.open = true;
      setFriendCode(suggested);
      setFriendCodeOpen(true);
    }
  }, [initData]);

  useEffect(() => {
    const image = new Image();
    let cancelled = false;
    let frame = 0;
    image.onload = () => {
      const decoded = typeof image.decode === 'function' ? image.decode() : Promise.resolve();
      decoded
        .then(() => {
          if (!cancelled)
            frame = requestAnimationFrame(() => {
              if (!cancelled)
                frame = requestAnimationFrame(() => {
                  if (!cancelled) setIconArtReady(true);
                });
            });
        })
        .catch(() => {
          if (!cancelled) setIconArtReady(false);
        });
    };
    image.onerror = () => setIconArtReady(false);
    image.src = `${import.meta.env.BASE_URL}profile-icons-selected.webp`;
    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      image.onload = null;
      image.onerror = null;
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    if (!user?.id) {
      setLoading(false);
      setProjects([]);
      setProjectsError(null);
      return;
    }
    if (!initData) {
      setLoading(false);
      setProjects([]);
      setProjectsError('auth');
      return;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);
    setLoading(true);
    setProjectsError(null);
    fetch(`/api/user-projects/${user.id}`, {
      headers: { 'x-telegram-init-data': initData },
      signal: controller.signal,
    })
      .then((response) => {
        if (response.status === 401 || response.status === 403) throw new Error('telegram-auth');
        if (!response.ok) throw new Error('Projects unavailable');
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Invalid projects response');
        const valid = data.filter((p): p is Project => p && (typeof p.id === 'number' || typeof p.id === 'string') &&
          typeof p.name === 'string' && typeof p.status === 'string');
        if (controller.signal.aborted) return;
        const finished = (p: Project) => Number(p.progress === 100 || ['Готово', 'Завершен'].includes(p.status));
        const latest = (p: Project) => Date.parse(p.updatedAt || p.createdAt || '') || 0;
        setProjects(valid.sort((a, b) => finished(a) - finished(b) || latest(b) - latest(a)));
      })
      .catch((error) => {
        if (timedOut || error.name !== 'AbortError') {
          setProjects([]);
          setProjectsError(error.message === 'telegram-auth' ? 'auth' : 'unavailable');
        }
      })
      .finally(() => {
        clearTimeout(timeout);
        if (!controller.signal.aborted || timedOut) setLoading(false);
      });
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [active, user?.id, initData, projectsReload]);

  useEffect(() => {
    if (!active) return;
    if (!user?.id || !initData) {
      setReferralCode(null);
      setReferralLoading(false);
      setReferralError(null);
      return;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);
    setReferralLoading(true);
    setReferralError(null);
    setReferralCode(null);
    fetch(`/api/referrals/stats/${user.id}`, {
      headers: { 'x-telegram-init-data': initData },
      signal: controller.signal,
    })
      .then((response) => {
        if (response.status === 404) throw new Error('referral-user-missing');
        if (!response.ok) throw new Error('Referral unavailable');
        return response.json();
      })
      .then((data) => {
        if (typeof data.referralCode !== 'string' || !data.referralCode.trim())
          throw new Error('Invalid referral code');
        setReferralCode(data.referralCode);
      })
      .catch((error) => {
        if (timedOut || error.name !== 'AbortError')
          setReferralError(error.message === 'referral-user-missing' ? 'missing' : 'unavailable');
      })
      .finally(() => {
        clearTimeout(timeout);
        if (!controller.signal.aborted || timedOut) setReferralLoading(false);
      });
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [active, user?.id, initData, referralReload]);

  const copyCode = async () => {
    if (!referralCode) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(referralCode);
      hapticFeedback?.light();
      toast({
        title: t('profilePage.codeCopied'),
        description: `${t('profilePage.yourReferralCodeIs')} ${referralCode}`,
      });
    } catch {
      toast({
        title: t('profilePage.error'),
        description: ru ? 'Не удалось скопировать код' : 'Could not copy the code',
        variant: 'destructive',
      });
    }
  };
  const share = (withReferral: boolean) => {
    if (withReferral && !referralCode) return;
    const result = withReferral ? inviteFriend(referralCode!) : shareApp(t('profilePage.shareAppMessage'));
    toast(
      result.success
        ? {
            title: ru ? 'Открываем Telegram' : 'Opening Telegram',
            description: withReferral ? t('profilePage.codeAddedToLink') : undefined,
          }
        : {
            title: t('profilePage.error'),
            description: t('profilePage.telegramOpenError'),
            variant: 'destructive',
          },
    );
  };
  const getCsrfToken = async () => {
    const tokenResponse = await fetch('/api/csrf-token', {
      headers: { 'x-telegram-init-data': initData },
      credentials: 'include',
    });
    if (!tokenResponse.ok)
      throw new Error(
        ru
          ? 'Не удалось подготовить запрос. Попробуйте позже.'
          : 'Could not prepare the request. Try again later.',
      );
    const tokenData = await tokenResponse.json();
    const token = tokenData.csrfToken || tokenData.token;
    if (typeof token !== 'string' || !token) throw new Error(t('profilePage.applyCodeLater'));
    return token as string;
  };
  const connectReferral = async () => {
    if (!user?.id || !initData || referralInitializingRef.current) return;
    referralInitializingRef.current = true;
    setReferralInitializing(true);
    try {
      const token = await getCsrfToken();
      const response = await fetch('/api/referrals/user/init', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'x-telegram-init-data': initData,
          'x-csrf-token': token,
        },
        body: '{}',
      });
      if (!response.ok) throw new Error(t('profilePage.applyCodeLater'));
      const data = await response.json();
      if (typeof data.referralCode !== 'string' || !data.referralCode.trim())
        throw new Error(t('profilePage.applyCodeLater'));
      setReferralCode(data.referralCode);
      setReferralError(null);
    } catch {
      setReferralError('unavailable');
    } finally {
      referralInitializingRef.current = false;
      setReferralInitializing(false);
    }
  };
  const applyCode = async () => {
    const normalizedCode = friendCode.trim().toUpperCase();
    if (!normalizedCode || !user?.id || !initData || !referralCode || applyingRef.current) return;
    if (!/^[A-Z0-9]{4,50}$/.test(normalizedCode)) {
      setCodeError(ru ? 'Введите код из латинских букв и цифр' : 'Use letters A–Z and numbers');
      return;
    }
    if (normalizedCode === referralCode?.toUpperCase()) {
      setCodeError(ru ? 'Нельзя применить собственный код' : 'You cannot use your own code');
      return;
    }
    setCodeError('');
    applyingRef.current = true;
    setApplying(true);
    try {
      const token = await getCsrfToken();
      const response = await fetch('/api/referral/apply', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'x-telegram-init-data': initData,
          'x-csrf-token': token,
        },
        body: JSON.stringify({ userId: user.id, referralCode: normalizedCode }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || body.error || t('profilePage.applyCodeError'));
      }
      setFriendCode('');
      hapticFeedback?.medium();
      toast({
        title: t('profilePage.codeApplied'),
        description: ru
          ? 'Код принят. Статус бонуса появится в реферальной программе.'
          : 'Code accepted. Check the referral program for reward status.',
      });
    } catch (error) {
      setCodeError(error instanceof Error ? error.message : t('profilePage.applyCodeLater'));
    } finally {
      applyingRef.current = false;
      setApplying(false);
    }
  };
  const addToHome = () => {
    try {
      if (!webApp?.addToHomeScreen) throw new Error('Unavailable');
      homeScreen.add();
      toast({
        title: t('profilePage.addingToHomeScreen'),
        description: t('profilePage.followBrowserInstructions'),
      });
    } catch {
      toast({
        title: t('profilePage.featureUnavailable'),
        description: t('profilePage.browserNotSupported'),
        variant: 'destructive',
      });
    }
  };
  const openExternal = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

  return (
    <main className={`profile-page${iconArtReady ? ' has-icon-art' : ''}`} data-testid="profile-page">
      <div className="profile-content pj-layout">
        <div className="pj-left">
          <ProfileJourney onNavigate={onNavigate} onOpenDemo={onOpenDemo} active={active}
            identity={user && <div className="pj-identity">
              <div className="profile-avatar" data-testid="user-avatar">
                {user.photo_url && !photoFailed
                  ? <img src={user.photo_url} alt="" onError={() => setPhotoFailed(true)} />
                  : <span>{initials}</span>}
              </div>
              <div>
                <h1 data-testid="user-name">{name}</h1>
                {user.username && <p data-testid="user-username">@{user.username}</p>}
              </div>
            </div>}
            projects={projects.length > 0 && <section data-testid="profile-client">
              <div className="pj-hero pj-client">
                <div className="pj-label">{t('profilePage.myProjects')}</div>
                <h2>{projects[0].name}</h2>
                <span className="pj-status">{projectStatus(projects[0], ru)}</span>
                <ProfileArtwork className="pj-project-art" src={projectsArtwork}/>
              </div>
              {typeof projects[0].progress === 'number' && <div className="pj-client-progress">
                <div>{ru ? 'Готовность' : 'Progress'} <strong>{Math.round(projects[0].progress)}%</strong></div>
                <progress value={projects[0].progress} max={100} aria-label={ru ? 'Готовность' : 'Progress'}/>
              </div>}
              <a className="pj-cta" href={telegramRequest((ru ? 'Здравствуйте! Хочу обсудить следующий шаг по проекту «' : 'Hello! I’d like to discuss the next step for “') + projects[0].name + (ru ? '».' : '”.'))}
                onClick={e => { profileEvent('contact_open'); openContact(e); }} target="_blank" rel="noopener noreferrer">
                <img src={telegram} width="21" height="21" alt=""/>{ru ? 'Написать по проекту' : 'Discuss this project'}
              </a>
              <div className="profile-project-list pj-list">
                <div className="profile-project-list-heading">
                  <span>{ru ? 'Ваши приложения' : 'Your apps'}</span>
                  <button type="button" onClick={() => onNavigate('constructor')} aria-label={t('profilePage.createNewProject')}>
                    <Plus size={16} aria-hidden="true"/>{ru ? 'Добавить' : 'Add'}
                  </button>
                </div>
                {projects.map(project => <ProjectRow key={project.id} project={project} ru={ru}/>)}
              </div>
            </section>}/>
          {loading && !projects.length && <ProfileProjectsSkeleton label={t('profilePage.loadingProjects')}/>}
          {projectsError && <div className="pj-error" role="status">
            <p>{projectsError === 'auth'
              ? (ru ? 'Для доступа к вашим заказам откройте приложение заново в Telegram.' : 'Reopen the app in Telegram to access your orders.')
              : (ru ? 'Не удалось загрузить ваши проекты.' : 'Could not load your projects.')}</p>
            <button type="button" onClick={() => setProjectsReload(n => n + 1)}>{ru ? 'Попробовать снова' : 'Try again'}</button>
          </div>}
        </div>

        <div className="pj-right">
          <h2>{projects.length ? (ru ? 'Материалы проекта' : 'Project resources') : (ru ? 'Перед стартом' : 'Before we start')}</h2>
          <div className="pj-rows">
            <details className="pj-more">
              <summary className="pj-row" data-testid="profile-process">
                <ProfileArtwork src={helpArtwork}/>
                <span><strong>{ru ? 'Как пройдёт разработка' : 'How development works'}</strong>
                  <small>{ru ? 'От первых идей до запуска' : 'From your idea to launch'}</small></span><ChevronRight size={18}/>
              </summary>
              <ol className="pj-steps">
                <li>{ru ? 'Обсудим бизнес и выберем, что клиент сможет сделать в приложении.' : 'Choose what your customers should be able to do.'}</li>
                <li>{ru ? 'Согласуем функции, стоимость, сроки и договор.' : 'Agree on features, pricing, timing and terms.'}</li>
                <li>{ru ? 'Покажем дизайн, соберём приложение и проверим путь клиента.' : 'Review the design, build the app and test customer journeys.'}</li>
                <li>{ru ? 'После приёмки подготовим запуск в Telegram и обсудим поддержку.' : 'After sign-off, prepare for launch in Telegram and discuss support.'}</li>
              </ol>
            </details>
            <button type="button" className="pj-row" onClick={() => onNavigate('contract')} data-testid="profile-contract">
              <ProfileArtwork src={projectsArtwork}/>
              <span><strong>{ru ? 'Проект договора' : 'Draft agreement'}</strong>
                <small>{ru ? 'Условия разработки и поддержки' : 'Development and support terms'}</small></span><ChevronRight size={18}/>
            </button>
          </div>
          <h2>{ru ? 'Ещё в профиле' : 'More in your profile'}</h2>
          <div className="pj-rows">
            <button className="pj-row" type="button" onClick={() => { profileEvent('contact_open'); openTelegramLink('https://t.me/web4tgs'); }} data-testid="profile-contact">
              <ProfileArtwork src={contactArtwork}/>
              <span><strong>{ru ? 'Связаться со студией' : 'Contact the studio'}</strong><small>Telegram · @web4tgs</small></span><ArrowUpRight size={18}/>
            </button>
            <details className="pj-more" ref={benefits}>
              <summary className="pj-row" data-testid="profile-benefits">
                <ProfileArtwork src={inviteArtwork} lazy/>
                <span><strong>{ru ? 'Приглашения и бонусы' : 'Invitations and rewards'}</strong>
                  <small>{ru ? 'Код, награды и задания' : 'Codes, rewards and tasks'}</small></span><ChevronRight size={18}/>
              </summary>
              <section className="profile-section" aria-labelledby="profile-rewards-title">
                <div className="profile-section-heading">
                  <h2 id="profile-rewards-title">{t('profilePage.bonusesAndRewards')}</h2>
                </div>
                <button
                  className="profile-referral-feature"
                  type="button"
                  onClick={() => onNavigate('referral')}
                  data-testid="profile-referral-program"
                >
                  <span className="profile-referral-feature-copy">
                    <span className="profile-kicker">{ru ? 'ВМЕСТЕ ИНТЕРЕСНЕЕ' : 'BETTER TOGETHER'}</span>
                    <strong>{t('profilePage.inviteFriends')}</strong>
                    <span className="profile-feature-link">
                      {ru ? 'О программе' : 'About the program'} <ArrowUpRight size={15} aria-hidden="true" />
                    </span>
                  </span>
                  <ProfileArtwork src={inviteArtwork} lazy />
                </button>
                <div className="profile-perks-grid">
                  <button
                    className="profile-perk-card"
                    type="button"
                    onClick={() => onNavigate('rewards')}
                    data-testid="profile-rewards"
                  >
                    <span className="profile-perk-copy">
                      <strong>{t('profilePage.digitalRewards')}</strong>
                      <span>{ru ? 'Ваши достижения' : 'Your achievements'}</span>
                    </span>
                    <ProfileArtwork src={rewardsArtwork} lazy />
                    <span className="profile-perk-arrow" aria-hidden="true">
                      <ArrowUpRight size={16} />
                    </span>
                  </button>
                  <button
                    className="profile-perk-card"
                    type="button"
                    onClick={() => onNavigate('earning')}
                    data-testid="profile-earning"
                  >
                    <span className="profile-perk-copy">
                      <strong>{t('profilePage.coinEarning')}</strong>
                      <span>{ru ? 'Задания и монеты' : 'Tasks and coins'}</span>
                    </span>
                    <ProfileArtwork src={tasksArtwork} lazy />
                    <span className="profile-perk-arrow" aria-hidden="true">
                      <ArrowUpRight size={16} />
                    </span>
                  </button>
                </div>
              </section>

              <section className="profile-section" aria-labelledby="profile-invite-title">
                <div className="profile-section-heading">
                  <h2 id="profile-invite-title">{ru ? 'Ваш код приглашения' : 'Your invitation code'}</h2>
                </div>
                <div className="profile-invite-card">
                  <div className="profile-invite-top">
                    <ProfileArtwork className="profile-invite-art" src={inviteArtwork} lazy />
                    <div>
                      <h3>{t('profilePage.yourReferralCode')}</h3>
                      <p>
                        {referralLoading
                          ? ru
                            ? 'Загружаем код…'
                            : 'Loading code…'
                          : referralCode
                            ? t('profilePage.shareWithFriends')
                            : referralError === 'missing'
                              ? ru
                                ? 'Подключите реферальную программу'
                                : 'Connect the referral program'
                              : referralError
                                ? ru
                                  ? 'Не удалось загрузить код'
                                  : 'Could not load your code'
                                : ru
                                  ? 'Доступно после входа через Telegram'
                                  : 'Available after opening in Telegram'}
                      </p>
                    </div>
                  </div>
                  {referralCode && (
                    <div className="profile-code">
                      <span>{referralCode}</span>
                      <button
                        type="button"
                        onClick={copyCode}
                        aria-label={ru ? 'Скопировать реферальный код' : 'Copy referral code'}
                        data-testid="button-copy-referral"
                      >
                        <Copy size={18} />
                      </button>
                    </div>
                  )}
                  {referralError === 'missing' && (
                    <button
                      type="button"
                      className="profile-retry-link"
                      disabled={referralInitializing}
                      onClick={connectReferral}
                    >
                      {referralInitializing ? (ru ? 'Подключаем…' : 'Connecting…') : ru ? 'Подключить' : 'Connect'}
                    </button>
                  )}
                  {referralError === 'unavailable' && (
                    <button
                      type="button"
                      className="profile-retry-link"
                      onClick={() => setReferralReload((n) => n + 1)}
                    >
                      {ru ? 'Попробовать снова' : 'Try again'}
                    </button>
                  )}
                  <button
                    className="profile-primary-button"
                    type="button"
                    disabled={!referralCode}
                    onClick={() => share(true)}
                    data-testid="button-invite-friend"
                  >
                    <Users size={18} />
                    {t('profilePage.inviteFriend')}
                  </button>
                  <details
                    className="profile-code-details"
                    open={friendCodeOpen}
                    onToggle={(event) => setFriendCodeOpen(event.currentTarget.open)}
                  >
                    <summary>
                      {ru ? 'У меня есть код друга' : 'I have a friend’s code'}{' '}
                      <ChevronRight size={16} aria-hidden="true" />
                    </summary>
                    <div className="profile-code-form">
                      <label htmlFor="friend-referral">{t('profilePage.friendCode')}</label>
                      <div>
                        <input
                          id="friend-referral"
                          value={friendCode}
                          onChange={(e) => {
                            setFriendCode(e.target.value.toUpperCase());
                            setCodeError('');
                          }}
                          placeholder="WEB4TG…"
                          disabled={!user?.id || !initData || !referralCode}
                          autoCapitalize="characters"
                          maxLength={50}
                          aria-invalid={!!codeError}
                          aria-describedby={codeError ? 'friend-code-error' : undefined}
                          data-testid="input-friend-referral"
                        />
                        <button
                          type="button"
                          disabled={!user?.id || !initData || !referralCode || !friendCode.trim() || applying}
                          onClick={applyCode}
                          data-testid="button-apply-referral"
                        >
                          {applying ? '…' : t('profilePage.apply')}
                        </button>
                      </div>
                      {codeError && (
                        <p id="friend-code-error" role="alert">
                          {codeError}
                        </p>
                      )}
                      {!user?.id || !initData ? (
                        <p>
                          {ru
                            ? 'Откройте приложение в Telegram, чтобы применить код.'
                            : 'Open the app in Telegram to apply a code.'}
                        </p>
                      ) : (
                        !referralCode && (
                          <p>
                            {ru
                              ? 'Сначала подключите реферальную программу.'
                              : 'Connect the referral program first.'}
                          </p>
                        )
                      )}
                    </div>
                  </details>
                  <button
                    className="profile-share-button"
                    type="button"
                    onClick={() => share(false)}
                    data-testid="button-share-app"
                  >
                    <Share2 size={17} />
                    {t('profilePage.shareApp')}
                  </button>
                </div>
              </section>
            </details>
            <details className="pj-more">
              <summary className="pj-row" data-testid="profile-preferences">
                <ProfileArtwork src={themeArtwork} lazy/>
                <span><strong>{ru ? 'Настройки' : 'Settings'}</strong>
                  <small>{ru ? 'Тема, язык и быстрый доступ' : 'Theme, language and shortcuts'}</small></span><ChevronRight size={18}/>
              </summary>
              <div className="profile-settings-grid">
                <button
                  className="profile-setting-card"
                  type="button"
                  onClick={() => {
                    hapticFeedback?.medium();
                    toggleTheme();
                  }}
                  data-testid="profile-theme"
                >
                  <span className="profile-setting-copy">
                    <strong>{ru ? 'Тема приложения' : 'App appearance'}</strong>
                    <span>
                      {ru ? (theme === 'dark' ? 'Тёмная' : 'Светлая') : theme === 'dark' ? 'Dark' : 'Light'}
                    </span>
                  </span>
                  <ProfileArtwork src={themeArtwork} lazy />
                  <span className="profile-setting-arrow" aria-hidden="true">
                    <ArrowUpRight size={15} />
                  </span>
                </button>
                <button
                  className="profile-setting-card"
                  type="button"
                  onClick={addToHome}
                  data-testid="profile-add-home"
                >
                  <span className="profile-setting-copy">
                    <strong>{t('profilePage.addToHomeScreen')}</strong>
                    <span>{ru ? 'Быстрый доступ' : 'Quick access'}</span>
                  </span>
                  <span className="profile-home-art" aria-hidden="true">
                    <img src={homeArtwork} alt="" loading="lazy" />
                    <span className="profile-home-app-icon"><img src={homeBrandMark} alt="" /></span>
                  </span>
                  <span className="profile-setting-arrow" aria-hidden="true">
                    <ArrowUpRight size={15} />
                  </span>
                </button>
                <div className="profile-language-card">
                  <ProfileArtwork src={languageArtwork} lazy />
                  <div>
                    <label htmlFor="profile-language">{t('profilePage.interfaceLanguage')}</label>
                    <span>{ru ? 'Выберите язык' : 'Choose a language'}</span>
                  </div>
                  <select
                    id="profile-language"
                    className="profile-language-select"
                    value={language}
                    onChange={(e) => {
                      hapticFeedback?.light();
                      setLanguage(e.target.value === 'en' ? 'en' : 'ru');
                    }}
                  >
                    <option value="ru">Русский</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>
            </details>
            <details className="pj-more">
              <summary className="pj-row" data-testid="profile-support">
                <ProfileArtwork src={reviewArtwork} lazy/>
                <span><strong>{t('profilePage.support')}</strong>
                  <small>{ru ? 'Помощь, отзывы и соцсети' : 'Help, reviews and social media'}</small></span><ChevronRight size={18}/>
              </summary>
              <div className="profile-support-grid">
                <button
                  className="profile-setting-card"
                  type="button"
                  onClick={() => onNavigate('help')}
                  data-testid="profile-help"
                >
                  <span className="profile-setting-copy">
                    <strong>{t('profilePage.helpCenter')}</strong>
                    <span>{ru ? 'Ответы на вопросы' : 'Questions and answers'}</span>
                  </span>
                  <ProfileArtwork src={helpArtwork} lazy />
                  <span className="profile-setting-arrow" aria-hidden="true">
                    <ArrowUpRight size={15} />
                  </span>
                </button>
                <button
                  className="profile-setting-card"
                  type="button"
                  onClick={() => onNavigate('review')}
                  data-testid="profile-review"
                >
                  <span className="profile-setting-copy">
                    <strong>{t('profilePage.leaveReview')}</strong>
                    <span>{ru ? 'Поделитесь мнением' : 'Share your feedback'}</span>
                  </span>
                  <ProfileArtwork src={reviewArtwork} lazy />
                  <span className="profile-setting-arrow" aria-hidden="true">
                    <ArrowUpRight size={15} />
                  </span>
                </button>
                <div className="profile-social-links">
                  <button
                    type="button"
                    onClick={() => openExternal('https://instagram.com/web4tg')}
                    aria-label="Instagram @web4tg"
                    data-testid="profile-instagram"
                  >
                    <span className="profile-social-icon profile-icon-instagram">
                      <ProfileGlyph name="instagram" />
                    </span>
                    Instagram <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openExternal('https://tiktok.com/@web4tg')}
                    aria-label="TikTok @web4tg"
                    data-testid="profile-tiktok"
                  >
                    <span className="profile-social-icon profile-icon-tiktok">
                      <ProfileGlyph name="tiktok" />
                    </span>
                    TikTok <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </details>
          </div>
        </div>
        <footer className="profile-footer">
          WEB4TG <span>·</span> {t('profilePage.version')} 1.0.0
        </footer>
      </div>
    </main>
  );
}

export default memo(ProfilePage);
