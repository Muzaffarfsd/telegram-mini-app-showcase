import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Info } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { appTemplatesBase, availableFeaturesBase, storeCategories, subscriptionPlansBase, type StoreCategoryId } from './orderCatalog';
import shopArt from '../assets/order/glass-20261108-shop.webp';
import restaurantArt from '../assets/order/glass-20261108-restaurant.webp';
import fitnessArt from '../assets/order/glass-20261108-fitness.webp';
import servicesArt from '../assets/order/glass-20261108-services.webp';
import basicArt from '../assets/order/glass-20261108-basic.webp';
import paymentsArt from '../assets/order/glass-20261108-payments.webp';
import deliveryArt from '../assets/order/glass-20261108-delivery.webp';
import messageArt from '../assets/order/glass-20261108-communications.webp';
import marketingArt from '../assets/order/glass-20261108-marketing.webp';
import managementArt from '../assets/order/glass-20261108-management.webp';
import bookingArt from '../assets/order/glass-20261108-booking.webp';
import automationArt from '../assets/order/glass-20261108-ai.webp';
import integrationsArt from '../assets/order/glass-20261108-integrations.webp';
import subscriptionArt from '../assets/order/glass-20261108-support.webp';
import { OrderSkeleton } from './OrderSkeleton';
import { OrderInfoSheet } from './OrderInfoSheet';
import { OrderFeaturesStep } from './OrderFeaturesStep';
import { OrderReviewStep } from './OrderReviewStep';
import { OrderContractExperience } from './OrderContractExperience';
import type { Customer as OrderContractCustomer } from './OrderContractPanel';
import { translations } from '../lib/translations';
import { OrderDecisionDialog } from './OrderDecisionDialog';
import { getOrderSelection, readSavedOrderDraft, useOrderDraft, type OrderDraft } from './useOrderDraft';
import { rubWithUsd } from './orderPrice';
import { projectStories } from '../data/projectStories';
import { featureInfo, supportBenefitDetails, supportBenefitsByPlan, supportInfo, templateInfo } from './orderInfo';
import './OrderExperience.css';

type Template = typeof appTemplatesBase[number];
type ExchangeRate = { rubToUsd: number; effectiveDate: string; source: 'NBKR'; stale: boolean };
const art: Record<string, string> = {
  'ecommerce-basic': shopArt,
  restaurant: restaurantArt,
  'fitness-center': fitnessArt,
  services: servicesArt,
};
const templateShowcaseArt: Record<string, string> = {
  restaurant: '/order-editorial/restaurant-starbucks-v1.webp',
  services: '/home-editorial/lumi-home-no-header-v2.webp',
};
const featureArt: Record<string, string> = {
  'constructor.basicFeatures': basicArt,
  'constructor.paymentsCategory': paymentsArt,
  'constructor.deliveryCategory': deliveryArt,
  'constructor.communicationsCategory': messageArt,
  'constructor.marketingCategory': marketingArt,
  'constructor.managementCategory': managementArt,
  'constructor.bookingCategory': bookingArt,
  'constructor.aiAutomationCategory': automationArt,
  'constructor.integrationsCategory': integrationsArt,
};
const yearlyPrices: Record<string, number> = { minimal: 99000, standard: 149000, premium: 249000 };
const priceFormatter = new Intl.NumberFormat('ru-RU');
const money = (amount: number) => `${priceFormatter.format(amount)} ₽`;
// The agreement itself is Russian even when the application interface is English.
const russianText = (key: string): string => {
  const value = key.split('.').reduce<unknown>((part, item) => part && typeof part === 'object' ? (part as Record<string, unknown>)[item] : undefined, translations.ru);
  return typeof value === 'string' ? value : key;
};
const directionDescriptions: Record<string, { ru: string; en: string }> = {
  'ecommerce-basic': { ru: 'Каталог, корзина и оплата', en: 'Catalog, cart and payments' },
  restaurant: { ru: 'Меню, заказы и бронирование', en: 'Menu, orders and bookings' },
  'fitness-center': { ru: 'Запись, абонементы и прогресс', en: 'Bookings, memberships and progress' },
  services: { ru: 'Каталог услуг и онлайн-запись', en: 'Service catalog and bookings' },
};

// Only unambiguous matches are preselected; other projects remain a reference.
const projectDirections: Record<string, { templateId: string; category?: StoreCategoryId }> = {
  'muraka-fashion': { templateId: 'ecommerce-basic', category: 'clothes' },
  'women-fashion': { templateId: 'ecommerce-basic', category: 'clothes' },
  'nike-sneakers': { templateId: 'ecommerce-basic', category: 'sneakers' },
  'apple-store': { templateId: 'ecommerce-basic', category: 'tech' },
  'flower-store': { templateId: 'ecommerce-basic', category: 'flowers' },
  'takt-coffee': { templateId: 'restaurant' },
  'lumi-studio': { templateId: 'services' },
  'medical-center': { templateId: 'services' },
};
function orderRouteFromHash() {
  const [path, query = ''] = window.location.hash.slice(1).split('?', 2);
  if (path !== '/constructor') return null;
  const params = new URLSearchParams(query);
  const project = params.get('project');
  const id = project && Object.hasOwn(projectStories, project) ? project : null;
  return { id, resume: !id && params.get('resume') === '1' };
}

export default function OrderExperience(_props: { onNavigate: (section: string, data?: any) => void }) {
  const { language, t } = useLanguage();
  const ru = language === 'ru';
  const [step, setStep] = useState(1);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [storeCategory, setStoreCategory] = useState<StoreCategoryId | null>(null);
  const [extras, setExtras] = useState<string[]>([]);
  const [projectName, setProjectName] = useState('');
  const [contractCustomer, setContractCustomer] = useState<OrderContractCustomer>({ name: '', inn: '', address: '', email: '' });
  const [planId, setPlanId] = useState<string | null>(null);
  const [annual, setAnnual] = useState(false);
  const [referenceProject, setReferenceProject] = useState<string | null>(null);
  const [pendingReference, setPendingReference] = useState<string | null>(null);
  const [orderRoute, setOrderRoute] = useState(orderRouteFromHash);
  const handledRoute = useRef<ReturnType<typeof orderRouteFromHash>>(null);
  const [notice, setNotice] = useState('');
  const [exchangeRate, setExchangeRate] = useState<ExchangeRate | null>(null);
  const [rateStatus, setRateStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const rubToUsd = exchangeRate?.rubToUsd ?? null;
  const rateLabel = useMemo(() => {
    if (!exchangeRate) return rateStatus === 'loading' ? (ru ? 'Курс загружается' : 'Loading rate') : (ru ? 'Курс недоступен' : 'Rate unavailable');
    const price = (1 / exchangeRate.rubToUsd).toLocaleString(ru ? 'ru-RU' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const source = ru ? 'НБКР' : 'NBKR';
    const cached = exchangeRate.stale ? (ru ? ' · сохранён' : ' · cached') : '';
    return `1 USD ≈ ${price} ₽ · ${source}${cached}`;
  }, [exchangeRate, rateStatus, ru]);
  const [info, setInfo] = useState<{ kind: 'template' | 'feature' | 'plan'; id: string; storeCategory?: StoreCategoryId } | null>(null);
  const [pendingTemplate, setPendingTemplate] = useState<{ item: Template; category: StoreCategoryId | null } | null>(null);
  const draft = useOrderDraft({ step, templateId, storeCategory, extras, projectName, planId, annual, referenceProject });
  // The order tab stays mounted across navigation, so receive subsequent links too.
  useEffect(() => {
    const read = () => {
      // These controls are portaled to the body and would outlive the hidden tab.
      setInfo(null);
      setPendingTemplate(null);
      setPendingReference(null);
      setOrderRoute(orderRouteFromHash());
    };
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const response = await fetch('/api/exchange-rates/nbkr', { signal: controller.signal });
        if (!response.ok) throw new Error('Exchange rate unavailable');
        const data: unknown = await response.json();
        if (!data || typeof data !== 'object') throw new Error('Invalid exchange rate');
        const candidate = data as Partial<ExchangeRate>;
        if (candidate.source !== 'NBKR' || typeof candidate.stale !== 'boolean' || typeof candidate.rubToUsd !== 'number' || !Number.isFinite(candidate.rubToUsd) || candidate.rubToUsd <= 0 || typeof candidate.effectiveDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(candidate.effectiveDate)) throw new Error('Invalid exchange rate');
        if (!controller.signal.aborted) { setExchangeRate(candidate as ExchangeRate); setRateStatus('ready'); }
      } catch {
        if (!controller.signal.aborted) { setExchangeRate(null); setRateStatus('unavailable'); }
      }
    };
    void refresh();
    const interval = window.setInterval(refresh, 5 * 60 * 1000);
    return () => { controller.abort(); window.clearInterval(interval); };
  }, []);
  const { template, includedIds, selectedExtras, extraTotal, total } = useMemo(
    () => getOrderSelection(templateId, extras), [templateId, extras],
  );
  const selectedCategory = templateId === 'ecommerce-basic' ? storeCategories.find((item) => item.id === storeCategory) : undefined;
  const directionLabel = selectedCategory ? (ru ? selectedCategory.fullRu : selectedCategory.fullEn) : templateId === 'restaurant' ? (ru ? 'Ресторан и доставка' : 'Restaurant and delivery') : template ? t(template.nameKey) : '';
  const selectedArt = selectedCategory?.image || (template ? templateShowcaseArt[template.id] || art[template.id] : '');
  const plan = subscriptionPlansBase.find((item) => item.id === planId);

  const moveTo = useCallback((next: number) => {
    setNotice('');
    setStep(next);
    document.getElementById('root')?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const applyDraft = useCallback((saved: OrderDraft) => {
    setTemplateId(saved.templateId);
    setStoreCategory(saved.storeCategory);
    setExtras(saved.extras);
    setProjectName(saved.projectName);
    setPlanId(saved.planId);
    setAnnual(saved.annual);
    setReferenceProject(saved.referenceProject ?? null);
    moveTo(saved.step);
  }, [moveTo]);

  useEffect(() => {
    if (!draft.ready || !orderRoute || handledRoute.current === orderRoute) return;
    if (orderRoute.resume) {
      handledRoute.current = orderRoute;
      // The user explicitly chose the saved estimate in the profile.
      if (draft.storageAvailable) draft.restoreDraft(applyDraft, readSavedOrderDraft());
      return;
    }
    if (draft.pendingDraft) return;
    handledRoute.current = orderRoute;
    const { id } = orderRoute;
    if (!id || referenceProject === id) return;
    if (templateId || projectName || extras.length || planId || annual) {
      setPendingReference(id);
      return;
    }
    setReferenceProject(id);
    const direction = projectDirections[id];
    if (direction) {
      setTemplateId(direction.templateId);
      setStoreCategory(direction.category ?? null);
    }
  }, [draft.ready, draft.pendingDraft, draft.storageAvailable, draft.restoreDraft, applyDraft, orderRoute, templateId, projectName, extras, planId, annual, referenceProject]);

  const applyTemplate = (item: Template, category: StoreCategoryId | null = null) => {
    if (templateId !== item.id) setExtras([]);
    setTemplateId(item.id);
    setStoreCategory(item.id === 'ecommerce-basic' ? category : null);
    moveTo(2);
  };
  const chooseTemplate = (item: Template, category: StoreCategoryId | null = null) => {
    if (templateId && templateId !== item.id && selectedExtras.length > 0) {
      setPendingTemplate({ item, category });
      return;
    }
    applyTemplate(item, category);
  };
  const toggleFeature = (id: string) => {
    if (includedIds.has(id)) return;
    setExtras((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const openRequest = useCallback(() => {
    if (!template) return;
    const includedNames = availableFeaturesBase.filter((feature) => includedIds.has(feature.id)).map((feature) => `• ${t(feature.nameKey)}`).join('\n');
    const extraLines = selectedExtras.length
      ? selectedExtras.map((feature) => `• ${t(feature.nameKey)} — ${money(feature.price)}`).join('\n')
      : (ru ? '• Без дополнительных функций' : '• No additional features');
    const planLine = plan
      ? `${t(plan.nameKey)} — ${money(annual ? yearlyPrices[plan.id] : plan.price)}${annual ? (ru ? '/год' : '/year') : (ru ? '/мес' : '/month')}`
      : (ru ? 'Выбрать после запуска' : 'Choose after launch');
    const referenceLine = referenceProject ? (ru
      ? `Ориентир: ${projectStories[referenceProject].title[0]}\n`
      : `Reference project: ${projectStories[referenceProject].title[1]}\n`) : '';
    const message = ru
      ? `Здравствуйте! Хочу обсудить разработку приложения.\n\n📱 ПРОЕКТ\nНаправление: ${directionLabel}\n${referenceLine}Название: ${projectName.trim() || 'Обсудим позже'}\nОриентировочный срок: ${t(template.developmentTimeKey)}\n\n✓ ВКЛЮЧЕНО В ОСНОВУ\n${includedNames}\n\n＋ ДОПОЛНИТЕЛЬНЫЕ ФУНКЦИИ\n${extraLines}\n\n💰 СТОИМОСТЬ РАЗРАБОТКИ\nОснова: ${money(template.estimatedPrice)}\nДополнительные функции: ${money(extraTotal)}\nИтого ориентировочно: ${money(total)}\n\n🛠 ПОДДЕРЖКА ПОСЛЕ ЗАПУСКА\n${planLine}\n\nБуду рад(а) обсудить детали проекта.`
      : `Hello! I would like to discuss app development.\n\n📱 PROJECT\nCategory: ${directionLabel}\n${referenceLine}Project name: ${projectName.trim() || 'To be discussed'}\nEstimated time: ${t(template.developmentTimeKey)}\n\n✓ INCLUDED IN THE PACKAGE\n${includedNames}\n\n＋ ADDITIONAL FEATURES\n${extraLines}\n\n💰 DEVELOPMENT ESTIMATE\nBase: ${money(template.estimatedPrice)}\nAdditional features: ${money(extraTotal)}\nEstimated total: ${money(total)}\n\n🛠 SUPPORT AFTER LAUNCH\n${planLine}\n\nI would be happy to discuss the details.`;
    const url = `https://t.me/web4tgs?text=${encodeURIComponent(message)}`;
    try {
      if (window.Telegram?.WebApp?.openTelegramLink) window.Telegram.WebApp.openTelegramLink(url);
      else window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, [annual, directionLabel, extraTotal, includedIds, plan, projectName, referenceProject, ru, selectedExtras, t, template, total]);

  const continueOrder = useCallback(() => {
    if (info || pendingTemplate || pendingReference || draft.pendingDraft) return;
    if (step === 1 && !template) {
      setNotice(ru ? 'Выберите направление приложения' : 'Choose an app type');
      return;
    }
    if (step < 3) moveTo(step + 1);
    else openRequest();
  }, [info, pendingTemplate, pendingReference, draft.pendingDraft, moveTo, openRequest, ru, step, template]);

  useEffect(() => {
    window.addEventListener('web4tg:order-continue', continueOrder);
    return () => window.removeEventListener('web4tg:order-continue', continueOrder);
  }, [continueOrder]);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('web4tg:order-label', {
      detail: step === 1 ? '' : step === 3 ? (ru ? 'Обсудить в Telegram' : 'Discuss in Telegram') : (ru ? 'К итогу' : 'Review order'),
    }));
  }, [step, ru]);
  useEffect(() => {
    if (!info && previousStep.current !== step) {
      previousStep.current = step;
      const frame = requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(frame);
    }
  }, [step, info]);

  if (!draft.ready || (orderRoute?.resume && draft.pendingDraft)) return <OrderSkeleton label={ru ? 'Загрузка страницы заказа' : 'Loading order page'} />;

  const infoTemplate = info?.kind === 'template' ? appTemplatesBase.find((item) => item.id === info.id) : undefined;
  const infoFeature = info?.kind === 'feature' ? availableFeaturesBase.find((item) => item.id === info.id) : undefined;
  const infoPlan = info?.kind === 'plan' ? subscriptionPlansBase.find((item) => item.id === info.id) : undefined;
  const infoCopy = infoTemplate ? templateInfo[infoTemplate.id]?.[ru ? 'ru' : 'en']
    : infoFeature ? featureInfo[infoFeature.id]?.[ru ? 'ru' : 'en']
      : infoPlan ? supportInfo[infoPlan.id]?.[ru ? 'ru' : 'en'] : undefined;
  const infoIncluded = infoFeature ? includedIds.has(infoFeature.id) : false;
  const infoSelected = infoFeature ? extras.includes(infoFeature.id) : false;
  const templateItems = infoTemplate ? availableFeaturesBase.filter((feature) => feature.included || infoTemplate.features.includes(feature.id)).map((feature) => t(feature.nameKey)) : undefined;
  const ecommerce = appTemplatesBase.find((item) => item.id === 'ecommerce-basic')!;
  const infoCategory = info?.storeCategory ? storeCategories.find((item) => item.id === info.storeCategory) : undefined;
  const renderDirection = (item: Template, options: { title: string; description: string; image: string; category?: StoreCategoryId }) => {
    const category = options.category ?? null;
    const selected = templateId === item.id && (item.id !== 'ecommerce-basic' || storeCategory === category);
    const testSuffix = category ? `${item.id}-${category}` : item.id;
    return <div className="order-template-wrap order-showcase-wrap" key={testSuffix}>
      <button type="button" className={`order-template order-showcase-card ${selected ? 'is-selected' : ''}`} aria-pressed={selected} onClick={() => chooseTemplate(item, category)} data-testid={`template-${testSuffix}`}>
        <span className="order-template-copy order-showcase-copy"><strong>{options.title}</strong><span>{options.description}</span><small className="order-template-price">{ru ? 'от' : 'from'} {rubWithUsd(item.estimatedPrice, rubToUsd)}</small></span>
        <img className="order-template-art order-showcase-art" src={options.image} alt="" draggable={false} loading={category === 'clothes' ? 'eager' : 'lazy'} decoding="async" />
        <span className="order-template-action" aria-hidden="true">{ru ? 'Выбрать' : 'Choose'} <ArrowUpRight size={17} strokeWidth={1.8} /></span><span className="order-choice" aria-hidden="true">{selected && <Check size={12} strokeWidth={3} />}</span>
      </button>
      <button className="order-template-info" type="button" onClick={() => setInfo({ kind: 'template', id: item.id, storeCategory: category ?? undefined })} aria-label={`${ru ? 'Подробнее' : 'Details'}: ${options.title}`} data-testid={`template-info-${testSuffix}`}><Info size={18} strokeWidth={1.7} /></button>
    </div>;
  };

  return (
    <main className="order-page" data-order-step={step} data-testid="order-page">
      <div className="order-shell">
        <header className="order-heading" key={step}>
          <div className="order-progress" aria-label={ru ? `Шаг ${step} из 3` : `Step ${step} of 3`}>
            {step > 1 ? <button className="order-back" type="button" onClick={() => moveTo(step - 1)} aria-label={ru ? 'Назад' : 'Back'} data-testid="order-back"><ArrowLeft size={19} /></button> : <span className="order-progress-spacer" />}
            <span className="order-progress-label">{ru ? 'ШАГ' : 'STEP'} {String(step).padStart(2, '0')} <span>/</span> 03</span>
            <span className="order-progress-spacer" />
          </div>
          <div className="order-progress-track" aria-hidden="true">{[1, 2, 3].map((number) => <i className={number <= step ? 'is-active' : ''} key={number} />)}</div>
          <h1 ref={headingRef} tabIndex={-1}>{step === 1 ? (ru ? 'Стоимость приложения' : 'App pricing') : step === 2 ? (ru ? 'Добавьте нужные функции' : 'Choose your features') : (ru ? 'Всё готово к обсуждению' : 'Ready to discuss your app')}</h1>
          <p>{step === 1 ? (ru ? 'Выберите тип приложения, чтобы узнать примерную стоимость.' : 'Choose an app type to see an estimated price.') : step === 2 ? (ru ? 'Основное уже включено. Остальное — на ваш выбор.' : 'The essentials are included. Add anything else you need.') : (ru ? 'Проверьте детали — мы подготовим заявку в Telegram.' : 'Check the details and we’ll prepare a Telegram message.')}</p>
        </header>

        {referenceProject && <div className="order-reference" data-testid="order-project-reference">
          <div><small>{ru ? 'Ориентир для проекта' : 'Project reference'}</small><strong>{projectStories[referenceProject].title[ru ? 0 : 1]}</strong>
            {step === 1 && <span>{template ? (ru ? 'Выбранное направление можно изменить.' : 'You can change the selected direction.') : (ru ? 'Выберите подходящее направление ниже.' : 'Choose a suitable direction below.')}</span>}</div>
          {step === 1 && template && <button type="button" onClick={() => moveTo(2)} data-testid="order-reference-continue">{ru ? 'Продолжить' : 'Continue'} <ArrowRight size={16} /></button>}
        </div>}
        {step === 1 && <section className="order-template-list" aria-label={ru ? 'Направление приложения' : 'App type'}>
          {template && (template.id === 'fitness-center' || (template.id === 'ecommerce-basic' && (!storeCategory || storeCategory === 'shoes'))) && <div className="order-legacy-choice"><span>{ru ? 'Сохранённое направление' : 'Saved direction'}: {directionLabel}</span><button type="button" onClick={() => moveTo(2)} data-testid="continue-legacy-order">{ru ? 'Продолжить' : 'Continue'}</button></div>}
          <h2 className="order-direction-heading"><span>{ru ? 'Интернет-магазин' : 'Online store'}</span><small className="order-rate-note" aria-live="polite">{rateLabel}</small></h2>
          {storeCategories.filter((category) => category.id !== 'shoes').map((category) => renderDirection(ecommerce, { title: ru ? category.ru : category.en, description: ru ? category.descriptionRu : category.descriptionEn, image: category.image, category: category.id }))}
          <h2 className="order-direction-heading">{ru ? 'Другие направления' : 'Other directions'}</h2>
          {appTemplatesBase.filter((item) => item.id === 'restaurant' || item.id === 'services').map((item) => renderDirection(item, item.id === 'restaurant'
            ? { title: ru ? 'Ресторан и доставка' : 'Restaurant and delivery', description: ru ? 'Пример: Starbucks. Доставка — опция.' : 'Example: Starbucks. Delivery optional.', image: templateShowcaseArt.restaurant }
            : { title: t(item.nameKey), description: directionDescriptions.services[ru ? 'ru' : 'en'], image: '/home-editorial/lumi-home-no-header-v2.webp' }))}
          {notice && <p className="order-notice" role="alert">{notice}</p>}
        </section>}

        {step === 2 && template && <OrderFeaturesStep ru={ru} t={t} template={template} artSrc={selectedArt} directionLabel={directionLabel} projectName={projectName} onProjectNameChange={setProjectName} includedIds={includedIds} extras={extras} onToggleFeature={toggleFeature} onFeatureInfo={(id) => setInfo({ kind: 'feature', id })} onChangeTemplate={() => moveTo(1)} total={total} rubToUsd={rubToUsd} rateLabel={rateLabel} />}

        {step === 3 && template && <OrderReviewStep ru={ru} t={t} template={template} artSrc={selectedArt} directionLabel={directionLabel} projectName={projectName} includedIds={includedIds} selectedExtras={selectedExtras} extraTotal={extraTotal} total={total} planId={planId} annual={annual} yearlyPrices={yearlyPrices} onEdit={() => moveTo(2)} onPlan={setPlanId} onAnnual={setAnnual} onPlanInfo={(id) => setInfo({ kind: 'plan', id })} rubToUsd={rubToUsd} rateLabel={rateLabel} />}

        {step === 3 && template && <OrderContractExperience ru={ru} customer={contractCustomer} onCustomerChange={setContractCustomer} selection={{
          direction: selectedCategory?.fullRu || (template.id === 'restaurant' ? 'Ресторан и доставка' : russianText(template.nameKey)),
          projectName,
          includedFeatures: availableFeaturesBase.filter(feature => includedIds.has(feature.id)).map(feature => russianText(feature.nameKey)),
          extraFeatures: selectedExtras.map(feature => ({ name: russianText(feature.nameKey), price: feature.price })),
          estimatedTotal: total,
          support: plan ? { name: russianText(plan.nameKey), price: annual ? yearlyPrices[plan.id] : plan.price, period: annual ? 'year' : 'month' } : null,
        }} />}

        {!draft.storageAvailable && <p className="order-notice" role="status">{ru ? 'Черновик нельзя сохранить на этом устройстве. Заказ можно продолжить.' : 'This device cannot save the draft. You can still continue.'}</p>}
        {step === 2 && <div className="order-sticky-bar"><div className="order-sticky-copy"><small>{ru ? 'Разработка, ориентировочно' : 'Estimated development'}</small><strong aria-live="polite">{rubWithUsd(total, rubToUsd)}</strong></div><button type="button" className="order-sticky-action" onClick={continueOrder} data-testid="order-continue">{ru ? 'К итогу' : 'Review'} <ArrowRight size={17} /></button></div>}
        {step === 3 && <div className="order-actions"><button type="button" className="order-continue" onClick={continueOrder} data-testid="order-continue"><span>{ru ? 'Обсудить в Telegram' : 'Discuss in Telegram'}</span><ArrowRight size={18} /></button><p>{ru ? 'Откроется подготовленное сообщение — проверьте и отправьте его сами.' : 'A draft will open for you to review and send.'}</p></div>}
      </div>
      {info && infoCopy && (infoTemplate || infoFeature || infoPlan) && <OrderInfoSheet
        ru={ru} kind={info.kind} title={infoCategory ? (ru ? infoCategory.fullRu : infoCategory.fullEn) : infoTemplate?.id === 'restaurant' ? (ru ? 'Ресторан и доставка' : 'Restaurant and delivery') : t((infoTemplate || infoFeature || infoPlan)!.nameKey)}
        description={infoCopy.description} example={infoCopy.example} note={infoTemplate ? (ru ? `Ориентировочный срок: ${t(infoTemplate.developmentTimeKey)}. Подробности обсудим индивидуально.` : `Estimated timeline: ${t(infoTemplate.developmentTimeKey)}. We will discuss the details with you.`) : infoCopy.note}
        image={infoTemplate ? infoCategory?.image || templateShowcaseArt[infoTemplate.id] || art[infoTemplate.id] : infoFeature ? featureArt[infoFeature.categoryKey] : subscriptionArt}
        items={infoTemplate ? templateItems?.map((title) => ({ title })) : infoPlan ? supportBenefitsByPlan[infoPlan.id].map((key) => ({ title: t(`constructor.subscriptionFeatures.${key}`), description: supportBenefitDetails[key][ru ? 'ru' : 'en'] })) : undefined}
        billing={infoPlan ? { annual, monthlyPrice: money(infoPlan.price), annualPrice: money(yearlyPrices[infoPlan.id]), savings: money(infoPlan.price * 12 - yearlyPrices[infoPlan.id]), onChange: setAnnual } : undefined}
        priceLabel={infoTemplate ? (ru ? 'Разработка, ориентировочно' : 'Estimated development') : infoFeature ? (ru ? 'Стоимость разработки' : 'Development cost') : (ru ? 'Поддержка, отдельно' : 'Support, billed separately')}
        priceHint={infoTemplate || (infoFeature && !infoIncluded) ? rateLabel : undefined}
        price={infoTemplate ? `${ru ? 'от' : 'from'} ${rubWithUsd(infoTemplate.estimatedPrice, rubToUsd)}` : infoFeature ? (infoIncluded ? (ru ? 'Включено' : 'Included') : `+ ${rubWithUsd(infoFeature.price, rubToUsd)}`) : infoPlan ? `${money(annual ? yearlyPrices[infoPlan.id] : infoPlan.price)}${annual ? (ru ? '/год' : '/year') : (ru ? '/мес' : '/month')}` : ''}
        action={infoTemplate ? (templateId === infoTemplate.id && (infoTemplate.id !== 'ecommerce-basic' || storeCategory === (info.storeCategory ?? null)) ? (ru ? 'Выбрано' : 'Selected') : (ru ? 'Выбрать направление' : 'Choose this type')) : infoFeature ? (infoIncluded ? (ru ? 'Понятно' : 'Got it') : infoSelected ? (ru ? 'Убрать из заказа' : 'Remove from order') : (ru ? 'Добавить в заказ' : 'Add to order')) : infoPlan && planId === infoPlan.id ? (ru ? 'Выбрано' : 'Selected') : (ru ? 'Выбрать поддержку' : 'Choose support')}
        onClose={() => setInfo(null)}
        onAction={() => { if (infoTemplate) chooseTemplate(infoTemplate, info.storeCategory ?? null); if (infoFeature && !infoIncluded) toggleFeature(infoFeature.id); if (infoPlan) setPlanId(infoPlan.id); }}
      />}
      {orderRoute && draft.pendingDraft && <OrderDecisionDialog testId="order-draft-dialog" title={ru ? 'Продолжить заказ?' : 'Continue your order?'} description={ru ? 'На этом устройстве сохранён черновик. Он хранится здесь до 30 дней и не отправляется автоматически.' : 'A draft is saved on this device for up to 30 days. It is not sent automatically.'} primary={ru ? 'Восстановить' : 'Restore'} secondary={ru ? 'Начать заново' : 'Start over'} onPrimary={() => draft.restoreDraft(applyDraft)} onSecondary={() => draft.startNew(() => { setTemplateId(null); setStoreCategory(null); setExtras([]); setProjectName(''); setPlanId(null); setAnnual(false); setReferenceProject(null); moveTo(1); })} />}
      {pendingReference && !draft.pendingDraft && <OrderDecisionDialog testId="order-reference-dialog"
        title={ru ? 'Добавить проект как ориентир?' : 'Add this project as a reference?'}
        description={ru ? `Вы уже начали заказ. Добавить «${projectStories[pendingReference].title[0]}» как ориентир? Выбранное направление и функции сохранятся.` : `You already have an order in progress. Add “${projectStories[pendingReference].title[1]}” as a reference? Your selected direction and features will remain.`}
        primary={ru ? 'Добавить' : 'Add reference'} secondary={ru ? 'Оставить как есть' : 'Keep current order'}
        onPrimary={() => { setReferenceProject(pendingReference); setPendingReference(null); }} onSecondary={() => setPendingReference(null)} onCancel={() => setPendingReference(null)} />}
      {pendingTemplate && !draft.pendingDraft && <OrderDecisionDialog testId="order-switch-dialog" title={ru ? 'Сменить направление?' : 'Change direction?'} description={ru ? 'Дополнительные функции будут сброшены. Название и выбранная поддержка сохранятся.' : 'Additional features will be reset. Your project name and selected support will stay.'} primary={ru ? 'Сменить направление' : 'Change direction'} secondary={ru ? 'Оставить прежнее' : 'Keep current'} onPrimary={() => { const next = pendingTemplate; setPendingTemplate(null); applyTemplate(next.item, next.category); }} onSecondary={() => setPendingTemplate(null)} onCancel={() => setPendingTemplate(null)} />}
    </main>
  );
}
