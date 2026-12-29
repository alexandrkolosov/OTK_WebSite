// Микроразметка schema.org: общие узлы и сборщики, чтобы страницы не
// повторяли одно и то же руками. Строки сюда приходят «как есть» —
// неразрывные пробелы из typo.ts в микроразметку не попадают.
import { EMAIL, INN, OGRN, ORIGIN, PHONE_E164, TELEGRAM } from './site';

export const ORG_ID = `${ORIGIN}/#organization`;
export const SITE_ID = `${ORIGIN}/#website`;

/** Ссылка на организацию для полей provider / publisher / author. */
export const orgRef = { '@type': 'Organization', '@id': ORG_ID, name: 'ОТК', url: `${ORIGIN}/` };

export const postalAddress = {
  '@type': 'PostalAddress',
  streetAddress: 'наб. Академика Туполева, д. 15 к. 22, помещ. 1н',
  addressLocality: 'Москва',
  postalCode: '105005',
  addressCountry: 'RU',
};

/**
 * Полная карточка организации (главная страница). ИНН и ОГРН указаны явно:
 * в России работает несколько компаний с названием «ОТК», и поисковым системам
 * и ИИ-ассистентам нужен признак, по которому эту компанию не спутать с тёзками.
 * В sameAs добавляйте официальные профили компании (карточка в Яндекс Бизнесе,
 * страница работодателя и т. п.), когда они появятся.
 */
export const organization = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'ОТК',
  legalName: 'ООО «ОТК»',
  alternateName: ['OTK', 'otktrans.ru'],
  url: `${ORIGIN}/`,
  logo: `${ORIGIN}/logo.svg`,
  description:
    'Корпоративное транспортное обслуживание: аренда автомобилей с водителем, поездки сотрудников по заявке, доставка корреспонденции, обслуживание первых лиц, TMS-платформа управления автопарком.',
  email: EMAIL,
  telephone: PHONE_E164,
  foundingDate: '2015',
  areaServed: 'RU',
  taxID: INN,
  identifier: { '@type': 'PropertyValue', propertyID: 'ОГРН', value: OGRN },
  address: postalAddress,
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    telephone: PHONE_E164,
    email: EMAIL,
    areaServed: 'RU',
    availableLanguage: 'ru',
  },
  sameAs: [TELEGRAM],
};

export const website = {
  '@type': 'WebSite',
  '@id': SITE_ID,
  url: `${ORIGIN}/`,
  name: 'ОТК — корпоративный транспорт',
  inLanguage: 'ru-RU',
  publisher: { '@id': ORG_ID },
};

export interface Crumb {
  name: string;
  /** Путь от корня сайта, например "/uslugi/". */
  path: string;
}

/** BreadcrumbList: «Главная» подставляется сама, передавайте путь после неё. */
export const breadcrumbLd = (trail: Crumb[]): string =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Главная', path: '/' }, ...trail].map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: new URL(c.path, ORIGIN).href,
    })),
  });

export const faqLd = (items: { q: string; a: string }[]): string =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  });
