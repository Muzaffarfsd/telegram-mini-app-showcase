import type { MouseEvent } from 'react';
import type { DemoShareId } from '@shared/demoShare';
import { appTemplatesBase } from './orderCatalog';
import coffee from '../assets/showcase-art/takt-coffee.webp';
import coffeeEn from '../assets/showcase-localized/takt-coffee-en.webp';
import fashion from '../assets/showcase-art/muraka-fashion.webp';
import salon from '../assets/showcase-art/lumi-studio.webp';
import wholesale from '../assets/showcase-art/opt-market.webp';

type Text = readonly [string, string];
export type Scenario = {
  id: DemoShareId;
  tab: Text;
  headline: Text;
  intro: Text;
  cover: string;
  coverEn?: string;
  productImage: string;
  item: Text;
  field: Text;
  options: readonly Text[];
  prices: readonly number[];
  currency: '₽' | 'сом';
  merchant: Text;
  detail: Text;
  status: Text;
  action: Text;
  benefit: Text;
  tariff?: string;
  scope: Text;
  message: Text;
};

export const scenarios: Scenario[] = [
  {
    id: 'takt-coffee', tab: ['Кофейня','Café'], headline: ['Кофейня','Your café'],
    intro: ['Создадим приложение для предзаказов. Гости заберут кофе без очереди.', 'We build a preorder app so guests can pick up their coffee without waiting in line.'],
    cover: coffee, coverEn: coffeeEn, productImage: '/takt-coffee/press/cherry-mocha-320.webp',
    item: ['Вишнёвая мокка','Cherry mocha'], field: ['Объём','Cup size'],
    options: [['350 мл','350 ml'],['450 мл','450 ml']], prices:[290,335], currency:'сом',
    merchant: ['Бариста','Barista'], detail: ['Цельное молоко · Самовывоз в 12:30','Whole milk · Pickup at 12:30'],
    action: ['Отметить готовность','Mark as ready'], status: ['Можно забирать','Ready for pickup'],
    benefit: ['Бариста видит рецепт и время выдачи. Гость проверяет готовность в чеке.', 'The barista sees the recipe and pickup time. Guests can check the status on their receipt.'],
    tariff:'restaurant', scope: ['В основу входят меню, корзина, вход и бронирование. Пульт бариста и подключение кассы оценим отдельно.', 'The base includes a menu, cart, sign-in and booking. The barista counter and POS connection are quoted separately.'],
    message: ['Хочу приложение для кофейни, как у TAKT. Интересуют заказы с собой, выбор времени и пульт бариста.', 'I’d like a café app like TAKT with pickup orders, time slots and a barista counter.'],
  },
  {
    id: 'muraka-fashion', tab: ['Магазин','Shop'], headline: ['Магазин','Your shop'],
    intro: ['Создадим магазин одежды. Покупатели сами выберут цвет и размер.', 'We build a clothing store where shoppers can pick their colour and size.'],
    cover: fashion, productImage: '/muraka-fashion/transparent-v2/jacket-patchwork-product.webp',
    item: ['Куртка Patchwork Studio','Patchwork Studio jacket'], field: ['Размер','Size'],
    options: [['S','S'],['M','M'],['L','L'],['XL','XL']], prices:[24900], currency:'₽',
    merchant: ['Продавец','Seller'], detail: ['Белый цвет · 1 шт.','White · 1 item'],
    action: ['Подтвердить заказ','Confirm order'], status: ['Заказ подтверждён','Order confirmed'],
    benefit: ['Продавец получает модель, цвет и размер в одном заказе. Покупатель видит подтверждение.', 'The store receives style, colour and size in one order. The shopper sees confirmation.'],
    tariff:'ecommerce-basic', scope: ['В основу входят каталог, корзина, вход и платежи. Поиск, избранное и доставку можно добавить в расчёте.', 'Includes a catalog, cart, sign-in and payments. Add search, favorites and delivery in the estimate.'],
    message: ['Хочу магазин одежды в Telegram, как MURAKA. Нужны каталог, выбор размера и оформление заказа.', 'I’d like a Telegram store like MURAKA with a catalog, size selection and checkout.'],
  },
  {
    id:'lumi-studio', tab: ['Салон','Salon'], headline: ['Салон красоты','Your salon'],
    intro: ['Настроим онлайн-запись. Клиенты сами выберут мастера и свободное время.', 'We build a booking app so clients can choose a stylist and a time that suits them.'],
    cover: salon, productImage:'/lumi/generated/lumi-v4-hair-main.webp',
    item: ['Стрижка и укладка','Cut and styling'], field:['Время записи','Appointment time'],
    options:[['10:00','10:00'],['12:30','12:30'],['15:00','15:00']], prices:[3500], currency:'₽',
    merchant: ['Мастер','Stylist'], detail:['Алина · 90 мин','Alina · 90 min'],
    action: ['Подтвердить запись','Confirm booking'], status: ['Запись подтверждена','Booking confirmed'],
    benefit:['Мастер сразу видит услугу, время и длительность визита. Клиент получает подтверждение записи.', 'The stylist sees the service, time and duration. The client gets a booking confirmation.'],
    tariff:'services', scope: ['В основу входят услуги, запись, вход и платежи. Подключение к вашему расписанию обсудим отдельно.', 'Includes services, booking, sign-in and payments. We’ll discuss calendar integration separately.'],
    message: ['Хочу приложение для салона, как LUMI. Нужны выбор специалиста, расписание и подтверждение записи.', 'I’d like a salon app like LUMI with staff selection, a schedule and booking confirmation.'],
  },
  {
    id:'opt-market', tab:['Опт','B2B'], headline:['Оптовые заказы','Wholesale'],
    intro: ['Создадим оптовый каталог. Партнёры смогут заказать товар коробками.', 'We build a wholesale catalog so your partners can order by the case.'],
    cover: wholesale, productImage:'/b2b/generated/real-coffee-v1.webp',
    item: ['Lavazza Qualità Oro','Lavazza Qualità Oro'], field: ['Количество коробок','Number of cases'],
    options: [['1 коробка','1 case'],['2 коробки','2 cases'],['3 коробки','3 cases']], prices:[7200,14400,21600], currency:'₽',
    merchant: ['Менеджер','Manager'], detail: ['В коробке 6 пакетов по 1 кг','6 × 1 kg bags per case'],
    action: ['Принять в работу','Accept order'], status: ['Заказ принят','Order accepted'],
    benefit:['Менеджер получает состав партии и общую сумму. Партнёр видит, что заказ принят.', 'The manager gets the order breakdown and total. Buyers see that the order was accepted.'],
    scope:['Уточним объём каталога, условия для партнёров и обмен данными с вашей системой учёта.', 'We’ll ask about catalog size, trade pricing and inventory integration.'],
    message:['Хочу оптовое приложение, как «Партия». Нужны заказы коробками, прайс и условия для партнёров.', 'I’d like a wholesale app like Partiya with case orders, a price list and partner terms.'],
  },
];

export const basePrice = (s: Scenario) => appTemplatesBase.find(x => x.id === s.tariff)?.estimatedPrice;
export const contactFor = (s: Scenario, lang: 0 | 1) =>
  'https://t.me/web4tgs?text=' + encodeURIComponent((lang ? 'Hello! ' : 'Здравствуйте! ') + s.message[lang] + (lang ? ' What would the timeline and budget look like?' : ' Подскажите сроки и стоимость.'));

export function openContact(event: MouseEvent<HTMLAnchorElement>) {
  if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || !window.Telegram?.WebApp?.openTelegramLink) return;
  try {
    window.Telegram.WebApp.openTelegramLink(event.currentTarget.href);
    event.preventDefault();
  } catch { /* use the browser link */ }
}
