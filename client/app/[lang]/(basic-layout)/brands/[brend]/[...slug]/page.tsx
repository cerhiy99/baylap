import React from 'react';
import '../Goods.scss';
import { getDictionary } from '@/lib/dictionary';
import BreadCrumbs from '@/app/components/utils/BreadCrumbs';
import Sort from '@/app/components/goods/Sort/Sort';
import { GoodInterface } from '@/app/interfaces/goods';
import ListGoods from '@/app/components/goods/ListGoods';
import MyPagination from '@/app/components/MyPagination/MyPagination';
import { Locale } from '@/i18n.config'; // Імпортуємо Locale
import { Metadata } from 'next';
import IsAdmin from '@/app/components/utils/IsAdmin';
import { getLocalizedPath } from '@/app/components/utils/getLocalizedPath';
import Filters from '@/app/components/goods/Filters/Filters';
import { headers } from 'next/headers';
import { toSlug } from '@/app/components/utils/addittional';
import { notFound } from 'next/navigation';
import { getSeoFilterDescription } from '../../../goods/[...slug]/page';

type Props = {
  params: Promise<{ lang: Locale; slug: string[]; brend: string }>;
  // searchParams ТЕЖ має бути Promise
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export function normalizeLineName(brandName?: string, lineName?: string): string {
  const brand = (brandName || '').trim();
  const line = (lineName || '').trim();
  if (!line) return brand;
  if (!brand) return line;

  const escapedBrand = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startsWithBrandRegex = new RegExp(`^${escapedBrand}\\b[\\s:–—-]*`, 'i');

  const cleanLine = startsWithBrandRegex.test(line)
    ? line.replace(startsWithBrandRegex, '').trim() || line
    : line;

  const res = `${brand} ${cleanLine}`.trim();
  return res;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const { lang, brend, slug } = await params;

  // Отримуємо номер сторінки з останнього сегмента slug
  const page = slug[slug.length - 1];
  const pageNum = Number(page);

  if (isNaN(pageNum) || pageNum < 1) {
    return notFound();
  }

  // Перетворюємо searchParams в URLSearchParams
  const currentSearchParams = new URLSearchParams();
  for (const key in resolvedSearchParams) {
    const value = resolvedSearchParams[key];
    if (Array.isArray(value)) {
      value.forEach(v => currentSearchParams.append(key, v));
    } else if (value !== undefined) {
      currentSearchParams.set(key, value);
    }
  }

  let liniaSlug: string | undefined;

  if (slug.length > 1) {
    liniaSlug = slug[0];
  }

  // Запит даних з бекенду
  const {
    goods: data,
    totalGoods,
    totalPages,
    filters,
    realNameBrend,
  }: {
    goods: GoodInterface[];
    totalGoods: number;
    totalPages: number;
    filters: any;
    realNameBrend: string;
  } = await getData(
    page,
    limit,
    currentSearchParams,
    brend,
    lang === 'ru' ? 'uk' : 'ru',
    lang,
    liniaSlug,
  );

  if (!realNameBrend) {
    return notFound();
  }

  // Розбір лінії із ЧПУ (якщо URL вигляду /brands/{brend}/{linia}/{page})

  let realLinia: { id: number; name: string } | undefined;
  let liniaNameNoClean: string | undefined;

  if (slug.length > 1) {
    if (filters?.linias && Array.isArray(filters.linias)) {
      realLinia = filters.linias.find(
        (x: any) => toSlug(x.name || '').toLowerCase() === liniaSlug?.toLowerCase(),
      );
      if (realLinia) {
        liniaNameNoClean = realLinia.name;
      }
    }
  }
  const liniaName = normalizeLineName(realNameBrend, liniaNameNoClean);

  const cleanBaseUrl = (process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/+$/, '');

  // Формування ЧПУ-шляху з урахуванням лінії
  const brandPath = liniaSlug
    ? `/brands/${brend}/${liniaSlug}/${page}`
    : `/brands/${brend}/${page}`;

  const canonicalUrl = `${cleanBaseUrl}${lang === 'ru' ? '/ru' : ''}${brandPath}`;
  const uaUrl = `${cleanBaseUrl}${brandPath}`;
  const ruUrl = `${cleanBaseUrl}/ru${brandPath}`;

  const pageSuffixUa = page === '1' ? '' : ` — Сторінка ${page}`;
  const pageSuffixRu = page === '1' ? '' : ` — страница ${page}`;

  // Тексти Title та Description (з урахуванням лінії бренду)
  let titles: { ua: string; ru: string };
  let descriptions: { ua: string; ru: string };
  let seoDescription: null | string = null;
  if (realLinia) {
    const brendId: number = filters.brends.find(
      (x: { name: string; id: number }) => x.name == realNameBrend,
    ).id;
    seoDescription = await getSeoFilterDescription({
      type: 'brand_linia',
      lang: lang === 'ru' ? 'ru' : 'uk',
      brendId: brendId,
      liniaId: realLinia.id,
      categoryId: null,
      subcategoryId: null,
    });
  }

  if (liniaName) {
    titles = {
      ua: `Косметика ${realNameBrend} лінія ${liniaName} — купити з доставкою по Україні | BayLap${pageSuffixUa}`,
      ru: `Косметика ${realNameBrend} линия ${liniaName} — купить с доставкой по Украине | BayLap${pageSuffixRu}`,
    };
    descriptions = {
      ua: `Продукція ${realNameBrend} серії ${liniaName}. Великий каталог, ціни на косметику ${realNameBrend} в інтернет-магазині з доставкою по Україні${pageSuffixUa}`,
      ru: `Продукция ${realNameBrend} серии ${liniaName}. Большой каталог, цены на косметику ${realNameBrend} в интернет-магазине с доставкой по Украине${pageSuffixRu}`,
    };
  } else {
    titles = {
      ua: `Косметика ${realNameBrend} купити з доставкою по Україні | BayLap${pageSuffixUa}`,
      ru: `Косметика ${realNameBrend} купить с доставкой по Украине | BayLap${pageSuffixRu}`,
    };
    descriptions = {
      ua: `Вся лінійка продукції ${realNameBrend}. Великий каталог, ціни на косметику ${realNameBrend} в інтернет-магазині з доставкою по Україні${pageSuffixUa}`,
      ru: `Вся линейка продукции ${realNameBrend}. Большой каталог, цены на косметику ${realNameBrend} в интернет-магазине с доставкой по Украине${pageSuffixRu}`,
    };
  }

  // Перевірка індексації: видаляємо службові параметри перед перевіркою порожнечі query
  const checkQueryParams = new URLSearchParams(currentSearchParams.toString());
  checkQueryParams.delete('liniaName');
  checkQueryParams.delete('brendName');

  const hasMultipleLinias = (checkQueryParams.get('linia') || '').includes(',');
  const hasOtherQueryParams = checkQueryParams.toString() !== '';

  const isIndexAndFollow = !hasMultipleLinias && !hasOtherQueryParams;

  return {
    title: titles[lang] || titles.ua,
    description: seoDescription ? seoDescription : descriptions[lang] || descriptions.ua,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'x-default': uaUrl,
        uk: uaUrl,
        ru: ruUrl,
      },
    },
    robots: {
      index: isIndexAndFollow,
      follow: true,
      googleBot: {
        index: isIndexAndFollow,
        follow: true,
      },
    },
    openGraph: {
      title: titles[lang] || titles.ua,
      description: descriptions[lang] || descriptions.ua,
      url: canonicalUrl,
      type: 'website',
      siteName: 'Baylap',
    },
  };
}

const limit = 20;

// Оновлена функція getData для прийому searchParams
const getData = async (
  page: string,
  limit: number = 20,
  searchParams: URLSearchParams,
  brendName: string,
  delLeng: 'uk' | 'ru',
  lang: Locale,
  liniaSlug: string | undefined,
) => {
  try {
    // Формуємо рядок запиту з searchParams
    const queryParams = new URLSearchParams(searchParams);
    queryParams.set('page', page); // Встановлюємо поточну сторінку
    queryParams.set('limit', limit.toString()); // Встановлюємо ліміт

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_SERVER}goods/get?brendName=${brendName}${liniaSlug ? `&liniaSlug=${liniaSlug}` : ''}&${queryParams.toString()}&delLeng=${delLeng}`,
      { cache: 'no-cache' },
    );

    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }

    const data = await res.json();
    const { totalGoods, totalPages, filters, realNameBrend, realDescriptionBrend } = data;
    const goods = data.goods.map((x: any) => ({
      id: x.id,
      [`name${lang == 'ru' ? 'ru' : 'uk'}`]: x[`name${lang == 'ru' ? 'ru' : 'uk'}`],
      isDiscount: x.isDiscount,
      isBestseller: x.isBestseller,
      isNovetly: x.isNovetly,
      isHit: x.isHit,
      isFreeDelivery: x.isFreeDelivery,
      [`nameType${lang == 'ru' ? 'ru' : 'uk'}`]: x[`nameType${lang == 'ru' ? 'ru' : 'uk'}`],
      volumes: x.volumes.map((j: any) => ({
        id: j.id,
        nameVolume: j.nameVolume,
        volume: j.volume,
        price: j.price,
        discount: j.discount,
        priceWithDiscount: j.priceWithDiscount,
        isAvailability: j.isAvailability,
        url: j.url,
        isFreeDelivery: j.isFreeDelivery,
        art: j.art,
        imgs: j.imgs,
      })),
    }));
    return {
      totalGoods,
      totalPages,
      filters,
      realNameBrend,
      realDescriptionBrend,
      goods,
    };
  } catch (err) {
    console.error('Fetch error:', err);
    return {
      goods: [],
      totalGoods: 0,
      totalPages: 0,
      filters: {},
      realNameBrend: '',
      realDescriptionBrend: '',
    }; // Повертаємо порожні дані у випадку помилки
  }
};

const Page = async ({ params, searchParams }: Props) => {
  const { lang, slug, brend } = await params;
  const page = slug[slug.length - 1];
  const { miniGoods } = await getDictionary(lang);
  const resolvedSearchParams = await searchParams; // Це тепер реальний об'єкт

  // Перетворюємо searchParams в URLSearchParams для зручності
  const currentSearchParams = new URLSearchParams();
  for (const key in resolvedSearchParams) {
    const value = resolvedSearchParams[key];
    if (Array.isArray(value)) {
      value.forEach(v => currentSearchParams.append(key, v));
    } else if (value !== undefined) {
      currentSearchParams.set(key, value);
    }
  }

  let linia: undefined | string;
  let realLinia: undefined | { id: number; name: string };
  if (slug.length > 1) {
    linia = slug[0];
  }
  console.log(1, realLinia, slug);
  const {
    goods: data,
    totalGoods,
    totalPages,
    filters,
    realNameBrend,
    realDescriptionBrend,
  }: {
    goods: GoodInterface[];
    totalGoods: number;
    totalPages: number;
    filters: any;
    realNameBrend: string;
    realDescriptionBrend: string | null;
  } = await getData(
    page,
    limit,
    currentSearchParams,
    brend,
    lang == 'ru' ? 'uk' : 'ru',
    lang,
    linia,
  ); // Передаємо currentSearchParams

  let liniaSlug: string | undefined;

  if (slug.length > 1) {
    liniaSlug = slug[0];
  }

  const headersList = await headers();
  const userAgent = headersList.get('user-agent') || '';
  console.log(2, realLinia, slug);
  if (slug.length > 1) {
    if (filters?.linias && Array.isArray(filters.linias)) {
      realLinia = filters.linias.find(
        (x: any) => toSlug(x.name || '').toLowerCase() === liniaSlug?.toLowerCase(),
      );
    }
  }

  // Проста перевірка на мобільний пристрій
  const isMobile = /mobile|android|iphone|ipad|phone/i.test(userAgent);

  const listUrls = [
    {
      name: lang == 'ru' ? 'бренды' : 'бренди',
      url: getLocalizedPath(`/${lang}/brands`, lang),
    },
    {
      name: realNameBrend,
      url: getLocalizedPath(`/${lang}/brands/${brend}/1`, lang),
    },
  ];
  if (realLinia) {
    listUrls.push({
      name: realLinia.name,
      url: '',
    });
  }
  console.log(3, realLinia, slug);

  let seoDescription: null | string = null;
  if (realLinia) {
    const brendId: number = filters.brends.find(
      (x: { name: string; id: number }) => x.name == realNameBrend,
    ).id;
    seoDescription = await getSeoFilterDescription({
      type: 'brand_linia',
      lang: lang === 'ru' ? 'ru' : 'uk',
      brendId: brendId,
      liniaId: realLinia.id,
      categoryId: null,
      subcategoryId: null,
    });
  }
  console.log(4, realLinia, slug);

  return (
    <div className="goods-container">
      <BreadCrumbs lang={lang} listUrles={listUrls} />
      <div className="goods-main">
        {/* Передаємо фільтри, отримані з бекенду, та поточні searchParams */}
        <Filters
          filters={filters}
          lang={lang}
          currentSearchParams={currentSearchParams}
          noBrands
          brand={brend}
          realName={realNameBrend}
          isMob={isMobile}
          linia={linia}
        />
        <div className="sore-and-goods">
          <h1>{normalizeLineName(realNameBrend, realLinia?.name)}</h1>
          <IsAdmin>
            <div style={{ fontSize: '15px', fontWeight: '400' }}>
              {totalGoods} товаров
              <br />
              <br />
            </div>
          </IsAdmin>
          <Sort brend={brend} lang={lang} />
          <br />

          <ListGoods data={data} isFilter={true} lang={lang} dictionary={miniGoods} />
          {totalPages > 1 && (
            <MyPagination
              totalPages={totalPages}
              currentPage={parseInt(page)}
              currentPathname={`/${lang}/brands/${brend}${linia ? '/' + slug[0] : ''}`}
              currentSearchParams={currentSearchParams} // Передаємо очищені searchParams
              lang={lang}
            />
          )}
        </div>
      </div>
      {slug.length == 1 && !seoDescription && realDescriptionBrend && page == '1' && (
        <div className="desc" dangerouslySetInnerHTML={{ __html: realDescriptionBrend }} />
      )}
      {seoDescription && page == '1' && (
        <div
          className="desc"
          dangerouslySetInnerHTML={{
            __html: seoDescription,
          }}
        />
      )}
    </div>
  );
};

export default Page;
