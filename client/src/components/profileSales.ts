import type { DemoShareId } from '@shared/demoShare';
import { byId } from './homeScenarios';

export const requests: Record<DemoShareId, readonly [string, string, string, string, string, string, string]> = {
  'furniture-studio': ['мебельного салона', 'Каталог с ценами', 'Примерка мебели в 3D', 'Планировщик комнаты', 'Product catalog', '3D furniture preview', 'Room planner'],
  'china-buyer': ['закупок из Китая', 'Заявка по фото', 'Сравнение предложений', 'Расчёт доставки', 'Photo requests', 'Compare offers', 'Shipping estimates'],
  'muraka-fashion': ['магазина одежды', 'Каталог коллекций', 'Выбор размера', 'Оформление заказа', 'Collections', 'Size selection', 'Checkout'],
  'takt-coffee': ['кофейни', 'Меню напитков', 'Самовывоз ко времени', 'Экран бариста', 'Drink menu', 'Timed pickup', 'Barista dashboard'],
  'flower-store': ['цветочного магазина', 'Каталог букетов', 'Выбор размера', 'Записка флористу', 'Bouquet catalog', 'Bouquet sizes', 'Note to the florist'],
  'medical-center': ['клиники', 'Профили врачей', 'Выбор времени', 'Запись на приём', 'Doctor profiles', 'Available times', 'Appointment booking'],
  'apple-store': ['магазина техники', 'Сравнение моделей', 'Цвет и память', 'Пересчёт цены', 'Compare models', 'Color and storage', 'Live pricing'],
  'lumi-studio': ['салона красоты', 'Услуги и цены', 'Выбор мастера', 'Запись на время', 'Services and prices', 'Stylist selection', 'Online booking'],
  'women-fashion': ['магазина женской одежды', 'Готовые образы', 'Выбор размера', 'Корзина', 'Styled looks', 'Size selection', 'Shopping cart'],
  'nike-sneakers': ['магазина кроссовок', 'Фильтр по размеру', 'Каталог моделей', 'Оформление заказа', 'Size filter', 'Product catalog', 'Checkout'],
  'opt-market': ['оптового магазина', 'Оптовые цены', 'Заказ коробками', 'Условия для партнёров', 'Wholesale prices', 'Bulk orders', 'Partner terms'],
  'skincare-aura': ['магазина косметики', 'Подбор ухода', 'Карточки средств', 'Корзина', 'Skincare quiz', 'Product details', 'Shopping cart'],
  'jewelry-store': ['ювелирного магазина', 'Коллекции', 'Фото изделий', 'Оформление заказа', 'Collections', 'Product photos', 'Checkout'],
};

export const telegramRequest = (message: string) => 'https://t.me/web4tgs?text=' + encodeURIComponent(message);

export function profileRequest(id: DemoShareId, ru: boolean, features: string[]) {
  const opening = ru
    ? 'Здравствуйте! Хочу приложение для ' + requests[id][0] + ' в Telegram.'
    : 'Hello! I’d like a Telegram app like your ' + byId(id).headline[1] + ' example.';
  const list = features.length ? '\n' + (ru ? 'Из примера мне важны следующие функции' : 'Features I’d like') + '\n• ' + features.join('\n• ') : '';
  return telegramRequest(opening + list + (ru ? '\nСколько будет стоить разработка и когда можно запустить приложение?' : '\nHow much would development cost and when could we launch?'));
}

type Action = 'view' | 'select' | 'demo' | 'save' | 'contact_open' | 'estimate' | 'resume';

// Count intent separately from a confirmed order. No names, message bodies or Telegram IDs.
export function profileEvent(action: Action, label?: DemoShareId, value?: number) {
  if (navigator.doNotTrack === '1') return;
  const event = { category: 'conversion', action: 'profile_' + action, label, value, timestamp: Date.now() };
  void fetch('/api/analytics/events', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ events: [event] }), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
  }).catch(() => {});
}
