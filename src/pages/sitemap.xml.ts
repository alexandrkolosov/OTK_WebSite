import type { APIRoute } from 'astro';
import { execFileSync } from 'node:child_process';
import { articles } from '../lib/articles';
import { services } from '../lib/services';
import { ORIGIN } from '../lib/site';

// Карта сайта собирается при сборке (npm run build) и кладётся по тому же
// адресу, что и раньше: /sitemap.xml. Новая услуга или статья попадает в неё
// сама — отдельный файл вести не нужно.
//
// lastmod берётся из истории git: дата последнего коммита, затронувшего файлы
// страницы. Так дата меняется только тогда, когда страница действительно
// менялась, а не при каждой сборке. Если git недоступен, ставится дата сборки.

const today = new Date().toISOString().slice(0, 10);

function lastmod(...files: string[]): string {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : today;
  } catch {
    return today;
  }
}

// Общие файлы, от которых зависит вид каждой страницы, в расчёт не берутся:
// иначе любая правка шапки «обновляла» бы весь сайт.
const page = (path: string, file: string, changefreq: string, priority: string, ...more: string[]) => ({
  path,
  lastmod: lastmod(file, ...more),
  changefreq,
  priority,
});

const urls = [
  page('/', 'src/pages/index.astro', 'weekly', '1.0'),
  page('/uslugi/', 'src/pages/uslugi.astro', 'monthly', '0.9', 'src/lib/services.ts'),
  ...services.map((s) =>
    page(`/uslugi/${s.slug}/`, 'src/pages/uslugi/[slug].astro', 'monthly', '0.9', 'src/lib/services.ts'),
  ),
  page('/avtopark/', 'src/pages/avtopark.astro', 'monthly', '0.8'),
  page('/keysy/', 'src/pages/keysy.astro', 'monthly', '0.7'),
  page('/o-kompanii/', 'src/pages/o-kompanii.astro', 'monthly', '0.7'),
  page('/blog/', 'src/pages/blog/index.astro', 'weekly', '0.7', 'src/lib/articles.ts'),
  ...articles.map((a) => page(`/blog/${a.slug}/`, `src/pages/blog/${a.slug}.astro`, 'yearly', '0.6')),
  page('/kontakty/', 'src/pages/kontakty.astro', 'yearly', '0.8'),
  page('/politika-konfidencialnosti/', 'src/pages/politika-konfidencialnosti.astro', 'yearly', '0.3'),
];

export const GET: APIRoute = () => {
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url><loc>${ORIGIN}${u.path}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
      )
      .join('\n') +
    `\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
