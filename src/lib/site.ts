// Общие сведения о компании и сайте: один источник для шапки, подвала,
// микроразметки, карты сайта и скриптов.

export const ORIGIN = 'https://otktrans.ru';

export const PHONE = '+7 (495) 787-40-95';
export const PHONE_HREF = 'tel:+74957874095';
export const PHONE_E164 = '+7-495-787-40-95';
export const EMAIL = 'info@otktrans.ru';
export const TELEGRAM = 'https://t.me/OTKTransSiteBot';

export const ADDRESS = '105005, Москва, наб. Академика Туполева, д. 15 к. 22, помещ. 1н';
export const HOURS = 'Пн–Пт 9:00–19:00 · диспетчерская 24/7';
export const INN = '7704855189';
export const OGRN = '1147746052255';

/** Ключи раздела для подсветки пункта меню. */
export type NavKey = 'services' | 'fleet' | 'cases' | 'about' | 'blog' | 'contacts' | 'home';

export const NAV: { href: string; label: string; key: NavKey }[] = [
  { href: '/uslugi/', label: 'Услуги', key: 'services' },
  { href: '/avtopark/', label: 'Автопарк', key: 'fleet' },
  { href: '/keysy/', label: 'Кейсы', key: 'cases' },
  { href: '/o-kompanii/', label: 'О компании', key: 'about' },
  { href: '/blog/', label: 'Блог', key: 'blog' },
  { href: '/kontakty/', label: 'Контакты', key: 'contacts' },
];
