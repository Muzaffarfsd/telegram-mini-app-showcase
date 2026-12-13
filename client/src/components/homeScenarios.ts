import type { MouseEvent } from 'react';
import type { DemoShareId } from '@shared/demoShare';
import { appTemplatesBase } from './orderCatalog';
import sofas from '../assets/quick/detail/sofas-v9.webp?no-inline';
import sofasEn from '../assets/quick/detail/sofas-v9-en.webp?no-inline';
import coffeeEn from '../assets/showcase-localized/takt-coffee-en.webp?no-inline';
import buyerEn from '../assets/showcase-localized/china-buyer-en.webp?no-inline';

const art = import.meta.glob<string>(
  ['../assets/showcase-art/*.webp', '!../assets/showcase-art/*.preview.webp', '!../assets/showcase-art/furniture-studio.webp'],
  { eager: true, import: 'default', query: '?no-inline' }
);

const coverFor = (id: DemoShareId) => id === 'furniture-studio'
  ? sofas
  : art['../assets/showcase-art/' + id + '.webp'];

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
  currency: '₽' | 'сом' | '$';
  merchant: Text;
  detail: Text;
  status: Text;
  action: Text;
  benefit: Text;
  tariff?: string;
  scope: Text;
  message: Text;
};

const projects: Scenario[] = [
  {
    id: 'takt-coffee', tab: ['Кофейня','Café'], headline: ['Кофейня','Coffee shop'],
    intro: ['Гость соберёт напиток и заберёт кофе к нужному времени.', 'We build a preorder app so guests can pick up their coffee without waiting in line.'],
    cover: coverFor('takt-coffee'), coverEn: coffeeEn, productImage: '/takt-coffee/press/cherry-mocha-320.webp',
    item: ['Вишнёвая мокка','Cherry mocha'], field: ['Объём','Cup size'],
    options: [['350 мл','350 ml'],['450 мл','450 ml']], prices:[290,335], currency:'сом',
    merchant: ['Бариста','Barista'], detail: ['Цельное молоко · Самовывоз в 12:30','Whole milk · Pickup at 12:30'],
    action: ['Отметить готовность','Mark as ready'], status: ['Можно забирать','Ready for pickup'],
    benefit: ['Бариста видит рецепт и время выдачи. Гость проверяет готовность в чеке.', 'The barista sees the recipe and pickup time. Guests can check the status on their receipt.'],
    tariff:'restaurant', scope: ['В основу входят меню, корзина, вход и бронирование. Пульт бариста и подключение кассы оценим отдельно.', 'The base includes a menu, cart, sign-in and booking. The barista counter and POS connection are quoted separately.'],
    message: ['Хочу приложение для кофейни, как у TAKT. Интересуют заказы с собой, выбор времени и пульт бариста.', 'I’d like a café app like TAKT with pickup orders, time slots and a barista counter.'],
  },
  {
    id: 'muraka-fashion', tab: ['Одежда','Clothing'], headline: ['Магазин одежды','Clothing store'],
    intro: ['Новая коллекция, выбор размера и заказ прямо в Telegram.', 'We build a clothing store where shoppers can pick their colour and size.'],
    cover: coverFor('muraka-fashion'), productImage: '/muraka-fashion/transparent-v2/jacket-patchwork-product.webp',
    item: ['Куртка Patchwork Studio','Patchwork Studio jacket'], field: ['Размер','Size'],
    options: [['S','S'],['M','M'],['L','L'],['XL','XL']], prices:[24900], currency:'₽',
    merchant: ['Продавец','Seller'], detail: ['Белый цвет · 1 шт.','White · 1 item'],
    action: ['Подтвердить заказ','Confirm order'], status: ['Заказ подтверждён','Order confirmed'],
    benefit: ['Продавец получает модель, цвет и размер в одном заказе. Покупатель видит подтверждение.', 'The store receives style, colour and size in one order. The shopper sees confirmation.'],
    tariff:'ecommerce-basic', scope: ['В основу входят каталог, корзина, вход и платежи. Поиск, избранное и доставку можно добавить в расчёте.', 'Includes a catalog, cart, sign-in and payments. Add search, favorites and delivery in the estimate.'],
    message: ['Хочу магазин одежды в Telegram, как MURAKA. Нужны каталог, выбор размера и оформление заказа.', 'I’d like a Telegram store like MURAKA with a catalog, size selection and checkout.'],
  },
  {
    id:'lumi-studio', tab: ['Салон','Salon'], headline: ['Салон красоты','Beauty salon'],
    intro: ['Клиенты сами выберут услугу, мастера и свободное время.', 'We build a booking app so clients can choose a stylist and a time that suits them.'],
    cover: coverFor('lumi-studio'), productImage:'/lumi/generated/lumi-v4-hair-main.webp',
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
    intro: ['Партнёр закажет товар коробками по оптовой цене.', 'We build a wholesale catalog so your partners can order by the case.'],
    cover: coverFor('opt-market'), productImage:'/b2b/generated/real-coffee-v1.webp',
    item: ['Lavazza Qualità Oro','Lavazza Qualità Oro'], field: ['Количество коробок','Number of cases'],
    options: [['1 коробка','1 case'],['2 коробки','2 cases'],['3 коробки','3 cases']], prices:[7200,14400,21600], currency:'₽',
    merchant: ['Менеджер','Manager'], detail: ['В коробке 6 пакетов по 1 кг','6 × 1 kg bags per case'],
    action: ['Принять в работу','Accept order'], status: ['Заказ принят','Order accepted'],
    benefit:['Менеджер получает состав партии и общую сумму. Партнёр видит, что заказ принят.', 'The manager gets the order breakdown and total. Buyers see that the order was accepted.'],
    scope:['Уточним объём каталога, условия для партнёров и обмен данными с вашей системой учёта.', 'We’ll ask about catalog size, trade pricing and inventory integration.'],
    message:['Хочу оптовое приложение, как «Партия». Нужны заказы коробками, прайс и условия для партнёров.', 'I’d like a wholesale app like Partiya with case orders, a price list and partner terms.'],
  },
  {
    id: 'women-fashion', tab: ['Женская одежда', 'Womenswear'], headline: ['Женская одежда', 'Womenswear'],
    intro: ['Покупательница выберет вещь из образа и сразу закажет свой размер.', 'Shoppers can pick an item from a look and order it in their size.'],
    cover: coverFor('women-fashion'), productImage: '/women-fashion/black-dress-product.webp',
    item: ['Чёрное платье миди', 'Black midi dress'], field: ['Размер', 'Size'],
    options: [['XS','XS'],['S','S'],['M','M'],['L','L'],['XL','XL']], prices: [12900], currency: '₽',
    merchant: ['Стилист', 'Stylist'], detail: ['Без рукавов · 1 шт.', 'Sleeveless · 1 item'],
    action: ['Подтвердить заказ', 'Confirm order'], status: ['Заказ подтверждён', 'Order confirmed'],
    benefit: ['Выберите размер платья. Стилист увидит модель и размер, а покупательница получит подтверждение.', 'Choose a dress size. The stylist sees the exact item and size, and the shopper gets confirmation.'],
    tariff: 'ecommerce-basic', scope: ['В стоимость входят каталог, корзина, вход и платежи. Подборки образов и рекомендации оценим отдельно.', 'Includes a catalog, cart, sign-in and payments. Curated looks and recommendations are quoted separately.'],
    message: ['Хочу магазин женской одежды в Telegram. Нужны готовые образы, выбор размера и оформление заказа.', 'I’d like a womenswear shop on Telegram with curated looks, sizing and checkout.'],
  },
  {
    id: 'nike-sneakers', tab: ['Кроссовки', 'Sneakers'], headline: ['Магазин кроссовок', 'Sneaker store'],
    intro: ['Покупатель найдёт пару по размеру и закажет её прямо из каталога.', 'Shoppers can filter by size and order a pair from the catalog.'],
    cover: coverFor('nike-sneakers'), productImage: '/royal-step/airforce-1.webp',
    item: ["Nike Air Force 1 '07", "Nike Air Force 1 '07"], field: ['Размер EU', 'EU size'],
    options: [['40','40'],['41','41'],['42','42'],['43','43'],['44','44']], prices: [14900], currency: '₽',
    merchant: ['Продавец', 'Seller'], detail: ['Белые · 1 пара', 'White · 1 pair'],
    action: ['Подтвердить заказ', 'Confirm order'], status: ['Заказ подтверждён', 'Order confirmed'],
    benefit: ['Продавец видит модель, цвет и европейский размер. Покупателю не нужно повторять всё в чате.', 'The seller gets the model, colour and EU size. The shopper can skip repeating those details in chat.'],
    tariff: 'ecommerce-basic', scope: ['В стоимость входят каталог, корзина, вход и платежи. Фильтр по размеру и сверку остатков с вашим складом оценим отдельно.', 'Includes a catalog, cart, sign-in and payments. Size filters and inventory sync are quoted separately.'],
    message: ['Хочу магазин кроссовок в Telegram. Нужны фильтр по размеру, каталог моделей и оформление заказа.', 'I’d like a sneaker shop on Telegram with size filters, a product catalog and checkout.'],
  },
  {
    id: 'apple-store', tab: ['Техника', 'Tech'], headline: ['Магазин техники', 'Electronics store'],
    intro: ['Покупатель сравнит модели и сразу увидит цену нужной комплектации.', 'Shoppers can compare models and see the price for each configuration.'],
    cover: coverFor('apple-store'), productImage: '/apple-store/generated/sizes/iphone-17-lavender-480.webp',
    item: ['iPhone 17', 'iPhone 17'], field: ['Объём памяти', 'Storage'],
    options: [['256 ГБ','256 GB'],['512 ГБ','512 GB']], prices: [99900,115900], currency: '₽',
    merchant: ['Продавец', 'Seller'], detail: ['Лавандовый · 1 шт.', 'Lavender · 1 item'],
    action: ['Подтвердить заказ', 'Confirm order'], status: ['Заказ подтверждён', 'Order confirmed'],
    benefit: ['При смене объёма памяти меняется цена. Продавец получает заказ с точной комплектацией и суммой.', 'The price updates as you change storage. The seller receives the exact configuration and total.'],
    tariff: 'ecommerce-basic', scope: ['В стоимость входят каталог, корзина, вход и платежи. Сравнение моделей и правила расчёта цен обсудим отдельно.', 'Includes a catalog, cart, sign-in and payments. We’ll discuss product comparisons and pricing rules separately.'],
    message: ['Хочу магазин техники в Telegram. Нужны сравнение моделей, выбор цвета и памяти с пересчётом цены.', 'I’d like an electronics store on Telegram with comparisons, colour and storage options and live pricing.'],
  },
  {
    id: 'furniture-studio', tab: ['Мебель', 'Furniture'], headline: ['Мебельный салон', 'Furniture showroom'],
    intro: ['Клиент примерит диван в виртуальной комнате и оценит его габариты.', 'Customers can try a sofa in a virtual room and check the fit.'],
    cover: coverFor('furniture-studio'), coverEn: sofasEn, productImage: '/furniture/studio/abo-b07p5lmn2c/studio.small.webp',
    item: ['Диван Sloane', 'Sloane sofa'], field: ['Что уточнить?', 'What would you like to check?'],
    options: [['Цену','Price'],['Наличие','Stock'],['Доставку','Delivery']], prices: [], currency: '₽',
    merchant: ['Менеджер', 'Manager'], detail: ['Rivet · Ширина 163 см', 'Rivet · 163 cm wide'],
    action: ['Принять заявку', 'Accept enquiry'], status: ['Заявка принята', 'Enquiry received'],
    benefit: ['Менеджер видит модель дивана и вопрос клиента. Можно сразу обсудить цену, наличие или доставку.', 'The manager gets the sofa model and the customer’s question about pricing, stock or delivery.'],
    scope: ['Уточним объём каталога и наличие 3D-моделей. Рассчитаем стоимость витрины и планировщика комнаты.', 'We’ll check catalog size and available 3D models, then quote the showroom and room planner.'],
    message: ['Хочу мебельный салон в Telegram. Интересуют каталог, просмотр мебели в 3D и планировщик комнаты.', 'I’d like a furniture showroom on Telegram with a catalog, 3D views and a room planner.'],
  },
  {
    id: 'flower-store', tab: ['Цветы', 'Flowers'], headline: ['Цветочный магазин', 'Flower shop'],
    intro: ['Клиент выберет букет по фото и передаст флористу свои пожелания.', 'Customers can pick a bouquet by photo and send the florist a request.'],
    cover: coverFor('flower-store'), productImage: '/flower-store/flowers-v6/pink-mix.webp',
    item: ['Нежный букет', 'Delicate bouquet'], field: ['Желаемый размер', 'Preferred size'],
    options: [['S','S'],['M','M'],['L','L']], prices: [6900], currency: '₽',
    merchant: ['Флорист', 'Florist'], detail: ['Розы, эустома и гвоздики', 'Roses, lisianthus and carnations'],
    action: ['Принять в работу', 'Accept request'], status: ['Запрос принят', 'Request received'],
    benefit: ['Флорист видит букет и желаемый размер. На фото размер M, цена ориентировочная. Точную сумму уточнит флорист.', 'The florist sees the bouquet and preferred size. The photo shows size M. The florist will confirm the final price.'],
    tariff: 'ecommerce-basic', scope: ['В стоимость входят каталог, корзина, вход и платежи. Выбор даты, открытки и доставку обсудим отдельно.', 'Includes a catalog, cart, sign-in and payments. We’ll discuss date selection, gift cards and delivery separately.'],
    message: ['Хочу цветочный магазин в Telegram. Нужны каталог букетов, выбор размера и пожелания для флориста.', 'I’d like a flower shop on Telegram with a bouquet catalog, size options and notes for the florist.'],
  },
  {
    id: 'medical-center', tab: ['Клиника','Clinic'], headline: ['Медицинский центр','Medical center'],
    intro: ['Пациент выберет врача и время приёма без звонка в регистратуру.', 'Patients pick a doctor and an appointment time without calling reception.'],
    cover: coverFor('medical-center'), productImage: '/medical/generated/doctor-1.webp',
    item: ['Приём терапевта','GP consultation'], field: ['Время приёма','Appointment time'],
    options: [['10:00','10:00'],['13:00','13:00'],['16:00','16:00']], prices: [3500], currency: '₽',
    merchant: ['Администратор','Receptionist'], detail: ['Анна Морозова · 45 мин','Anna Morozova · 45 min'],
    action: ['Подтвердить запись','Confirm booking'], status: ['Запись подтверждена','Booking confirmed'],
    benefit: ['Администратор видит врача, услугу и время. Пациент получает подтверждение записи.', 'Reception sees the doctor, service and time. The patient gets a booking confirmation.'],
    tariff: 'services', scope: ['В базовую стоимость входят каталог услуг, запись, вход и платежи. Связь с расписанием клиники оценим отдельно.', 'Includes a service catalog, booking, sign-in and payments. We quote clinic calendar integration separately.'],
    message: ['Хочу приложение для клиники. Нужны профили врачей, выбор времени и подтверждение записи.', 'I’d like a clinic app with doctor profiles, appointment slots and booking confirmations.'],
  },
  {
    id: 'china-buyer', tab: ['Байер','Sourcing'], headline: ['Закупки из Китая','China sourcing'],
    intro: ['В одной заявке байер увидит товар, объём и город доставки.', 'Buyers get the photo, quantity and destination in one request.'],
    cover: coverFor('china-buyer'), coverEn: buyerEn, productImage: '/china-buyer/sourcing/products/inspection-backpack/front.webp',
    item: ['Городской рюкзак','Everyday backpack'], field: ['Размер партии','Order quantity'],
    options: [['30 шт.','30 pcs'],['50 шт.','50 pcs'],['100 шт.','100 pcs']], prices: [], currency: '₽',
    merchant: ['Байер','Buyer'], detail: ['Синий · Доставка в Москву','Navy · Delivery to Moscow'],
    action: ['Взять в работу','Accept request'], status: ['Заявка принята','Request accepted'],
    benefit: ['Клиент указывает количество. Байер видит образец и город доставки, чтобы запросить цену партии у поставщика.', 'The client picks a quantity. The buyer sees the sample and destination and can request a supplier quote.'],
    scope: ['Уточним, как вы принимаете заявки, сравниваете предложения поставщиков и считаете доставку.', 'We’ll discuss how you collect requests, compare supplier offers and calculate delivery costs.'],
    message: ['Хочу приложение для закупок из Китая, как YANGBEN. Нужны заявки с фото, сравнение предложений и расчёт доставки.', 'I’d like a China sourcing app like YANGBEN with photo requests, offer comparisons and shipping estimates.'],
  },
  {
    id: 'skincare-aura', tab: ['Косметика','Skincare'], headline: ['Магазин косметики','Skincare store'],
    intro: ['Короткий тест поможет покупателю выбрать уход и собрать корзину.', 'A short quiz helps shoppers choose a routine and fill their cart.'],
    cover: coverFor('skincare-aura'), productImage: '/skincare-aura/hf_20260523_125233_9a9ba915-50a3-43d2-9144-19a9ad5dbb8f_min.webp',
    item: ['Сыворотка The Ordinary','The Ordinary serum'], field: ['Количество','Quantity'],
    options: [['1 шт.','1 unit'],['2 шт.','2 units'],['3 шт.','3 units']], prices: [1450,2900,4350], currency: '₽',
    merchant: ['Продавец','Seller'], detail: ['Ниацинамид 10% + цинк 1%','Niacinamide 10% + Zinc 1%'],
    action: ['Собрать заказ','Pack order'], status: ['Заказ собран','Order packed'],
    benefit: ['Покупатель выбирает количество. Продавец видит точное название средства и сколько флаконов нужно собрать.', 'The shopper picks a quantity. The seller sees the exact formula and how many bottles to pack.'],
    tariff: 'ecommerce-basic', scope: ['В базовую стоимость входят каталог, корзина, вход и платежи. Тест для подбора ухода оценим отдельно.', 'Includes a catalog, cart, sign-in and payments. We quote a skincare quiz separately.'],
    message: ['Хочу магазин косметики в Telegram. Интересуют подбор ухода по тесту, карточки средств и корзина.', 'I’d like a Telegram skincare store with a product quiz, detailed product pages and a cart.'],
  },
  {
    id: 'jewelry-store', tab: ['Украшения','Jewelry'], headline: ['Магазин украшений','Jewelry store'],
    intro: ['Покупатель рассмотрит детали украшения и закажет его из коллекции.', 'Shoppers explore each piece up close and order from the collection.'],
    cover: coverFor('jewelry-store'), productImage: '/jewelry/tiffany-main-20261112/76394164-catalog.webp',
    item: ['Кольцо HardWear Micro','HardWear Micro ring'], field: ['Количество колец','Number of rings'],
    options: [['1 кольцо','1 ring'],['2 кольца','2 rings']], prices: [1800,3600], currency: '$',
    merchant: ['Консультант','Advisor'], detail: ['Tiffany · Жёлтое золото 18k','Tiffany · 18k yellow gold'],
    action: ['Подтвердить заказ','Confirm order'], status: ['Заказ подтверждён','Order confirmed'],
    benefit: ['Консультант видит модель, металл и количество. Покупателю не нужно пересылать скриншоты из каталога.', 'The advisor sees the design, metal and quantity. The customer can skip sending catalog screenshots.'],
    tariff: 'ecommerce-basic', scope: ['В базовую стоимость входят каталог, корзина, вход и платежи. Избранное и дополнительные фильтры обсудим отдельно.', 'Includes a catalog, cart, sign-in and payments. We can discuss favorites and extra filters separately.'],
    message: ['Хочу ювелирный магазин в Telegram. Нужны коллекции, крупные фото изделий и оформление заказа.', 'I’d like a Telegram jewelry store with collections, close-up photos and checkout.'],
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

export const groups = [
  { id: 'shops', name: ['Магазины', 'Shops'], ids: [
    'muraka-fashion', 'furniture-studio', 'flower-store', 'apple-store',
    'women-fashion', 'nike-sneakers', 'skincare-aura', 'jewelry-store'
  ] },
  { id: 'services', name: ['Услуги', 'Services'], ids: ['lumi-studio', 'medical-center'] },
  { id: 'food', name: ['Еда', 'Food'], ids: ['takt-coffee'] },
  { id: 'business', name: ['Опт', 'B2B'], ids: ['opt-market', 'china-buyer'] },
] as const satisfies readonly { id: string; name: Text; ids: readonly DemoShareId[] }[];

export type Group = typeof groups[number];

const projectMap = new Map(projects.map(item => [item.id, item]));
export const byId = (id: DemoShareId) => projectMap.get(id)!;
export const groupFor = (id: DemoShareId) => groups.find(group => group.ids.some(value => value === id))!;

// The general entrance mixes industries. Categories start a continuous tour from the chosen group.
export const tour: readonly DemoShareId[] = [
  'muraka-fashion', 'furniture-studio', 'lumi-studio', 'nike-sneakers', 'flower-store',
  'opt-market', 'women-fashion', 'medical-center', 'apple-store', 'china-buyer',
  'jewelry-store', 'skincare-aura', 'takt-coffee',
];
export const groupedTour = groups.flatMap<DemoShareId>(group => group.ids);
export function otherContact(lang: 0 | 1) {
  const request = lang ? 'Hello! I’d like to discuss a Telegram app for my business. My area is '
    : 'Здравствуйте! Хочу обсудить приложение в Telegram. У меня другой бизнес — ';
  return 'https://t.me/web4tgs?text=' + encodeURIComponent(request);
}
