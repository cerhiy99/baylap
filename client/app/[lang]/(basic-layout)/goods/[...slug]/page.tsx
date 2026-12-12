import React from 'react';
import '../Goods.scss';
import { getDictionary } from '@/lib/dictionary';
import BreadCrumbs from '@/app/components/utils/BreadCrumbs';
import Sort from '@/app/components/goods/Sort/Sort';
import { GoodInterface } from '@/app/interfaces/goods';
import ListGoods from '@/app/components/goods/ListGoods';
import MyPagination from '@/app/components/MyPagination/MyPagination';
import { Locale } from '@/i18n.config'; // Імпортуємо Locale
import { notFound } from 'next/navigation';
import { UkrToEng } from '@/app/components/utils/UkrToEng';
import { getLocalizedPath } from '@/app/components/utils/getLocalizedPath';
import SelectGoods from '../../select-goods/[id]/SelectGoods';
import Filters from '@/app/components/goods/Filters/Filters';
import { headers } from 'next/headers';

type Props = {
  params: Promise<{ lang: Locale; slug: string[] }>;
  searchParams: Promise<any>;
};

export type SeoComboType = 'category_brand' | 'subcategory_brand' | 'brand_linia';

interface FetchSeoDescriptionParams {
  type: SeoComboType;
  lang: 'uk' | 'ru';
  categoryId?: number | string | null;
  subcategoryId?: number | string | null;
  brendId?: number | string | null;
  liniaId?: number | string | null;
}

export async function getSeoFilterDescription({
  type,
  lang,
  categoryId,
  subcategoryId,
  brendId,
  liniaId,
}: FetchSeoDescriptionParams): Promise<string | null> {
  try {
    const query = new URLSearchParams({ type });

    if (type === 'category_brand') {
      if (!categoryId || !brendId) return null;
      query.set('categoryId', String(categoryId));
      query.set('brendId', String(brendId));
    } else if (type === 'subcategory_brand') {
      if (!subcategoryId || !brendId) return null;
      if (categoryId) query.set('categoryId', String(categoryId));
      query.set('subcategoryId', String(subcategoryId));
      query.set('brendId', String(brendId));
    } else if (type === 'brand_linia') {
      if (!brendId || !liniaId) return null;
      query.set('brendId', String(brendId));
      query.set('liniaId', String(liniaId));
    }

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_SERVER}seo-filter-description/find?${query.toString()}`,
      { cache: 'no-cache' },
    );

    if (!res.ok) return null;

    const record = await res.json();
    if (!record) return null;

    const rawText = lang === 'ru' ? record.descriptionru : record.descriptionuk;
    if (!rawText) return null;

    const cleaned = String(rawText).replaceAll('<p><br></p>', '').trim();
    return cleaned.length > 0 ? cleaned : null;
  } catch (error) {
    console.error('Error fetching SEO filter description:', error);
    return null;
  }
}

const getDataSelectGoods = async (id: string, lang: Locale) => {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_SERVER}goods/getForVolumeId/${id}?lang=${lang}`,
      { cache: 'no-cache' },
    );

    if (!res.ok) {
      return notFound();
    }

    const data = await res.json();
    return data; // Повертаємо розпарсені дані (товари)
  } catch (err) {
    console.error('Fetch error:', err);
    return notFound();
  }
};

const isTheInt = (value: string) => {
  return !Number.isInteger(Number(value));
};

export async function generateMetadata({ params, searchParams }: Props) {
  const { lang, slug } = await params;
  const searchParams2 = await searchParams;

  if (slug.length == 0) return notFound();
  else if (slug.length == 1 && isTheInt(slug[0])) {
    const id = slug[0];
    const baseUrl = new URL(process.env.NEXT_PUBLIC_BASE_URL!);
    const { good: product, indexVolume } = await getDataSelectGoods(id, lang);

    if (!product) {
      return notFound();
    }

    const volume = product.volumes[indexVolume] || product.volumes[0];

    const title =
      volume[`metaTitle${lang === 'ru' ? 'ru' : 'uk'}`] ||
      (lang === 'ru'
        ? product.nameru + ' - купить с доставкой по Украине'
        : product.nameuk + ' - купити з доставкою по Україні');

    const rawDescription =
      volume[`metaDescription${lang === 'ru' ? 'ru' : 'uk'}`] ||
      (lang === 'ru' ? product.descriptionru : product.descriptionuk) ||
      '';

    const plainDescription = rawDescription.replace(/<[^>]+>/g, '').slice(0, 200);
    const canonicalUrl = `${baseUrl}${lang === 'ru' ? 'ru/' : ''}goods/${id}`;
    const imageUrl = volume.imgs?.[0]?.img
      ? `${process.env.NEXT_PUBLIC_SERVER}${volume.imgs[0].img}`
      : '';

    return {
      title,
      description: plainDescription,
      metadataBase: new URL(baseUrl),
      alternates: {
        canonical: lang == 'ru' ? `${baseUrl}ru/goods/${id}` : `${baseUrl}goods/${id}`,
        languages: {
          'x-default': `${baseUrl}goods/${id}`,
          uk: `${baseUrl}goods/${id}`,
          ru: `${baseUrl}ru/goods/${id}`,
        },
      },
      openGraph: {
        title,
        description: plainDescription,
        url: canonicalUrl,
        type: 'website',
        siteName: 'Baylap',
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
        locale: lang === 'ru' ? 'ru_RU' : 'uk_UA',
      },
      twitter: {
        card: 'summary_large_image',
        images: [imageUrl],
      },
    };
  }

  const slugCopy = [...slug];
  const pageStr = slugCopy.pop() as string;
  await getDictionary(lang);
  const page = Number(pageStr);
  if (isNaN(page) || page < 1) {
    return notFound();
  }

  const currentSearchParams = new URLSearchParams();
  for (const key in searchParams2) {
    const value = searchParams2[key];
    if (Array.isArray(value)) {
      value.forEach(v => currentSearchParams.append(key, v));
    } else if (value !== undefined) {
      currentSearchParams.set(key, value);
    }
  }

  // Валідація та розбір сегментів ЧПУ: [category, subcategory?, brand-slug?]
  const brandSegments = slugCopy.filter(s => s.startsWith('brand-'));
  if (brandSegments.length > 1) return notFound();

  let brandSlug = '';
  let pathSegments = slugCopy;

  if (brandSegments.length === 1) {
    // brand-* має йти останнім сегментом перед сторінкою і не може бути першим без категорії
    if (slugCopy.indexOf(brandSegments[0]) !== slugCopy.length - 1 || slugCopy.length < 2) {
      return notFound();
    }
    brandSlug = brandSegments[0].replace(/^brand-/, '');
    pathSegments = slugCopy.slice(0, -1);
  }

  if (pathSegments.length > 2) return notFound();

  const category: string = pathSegments[0] || '';
  const subcategory: string = pathSegments[1] || '';

  if (brandSlug) {
    currentSearchParams.set('brendName', brandSlug);
  }

  const {
    selectCategory,
    selectSubcategory,
    realNameBrend,
    selectBrend,
  }: {
    goods: GoodInterface[];
    totalGoods: number;
    totalPages: number;
    filters: any;
    selectCategory?: any;
    selectSubcategory?: any;
    realNameBrend?: string;
    selectBrend?: any;
  } = await getData(
    pageStr,
    limit,
    currentSearchParams,
    category,
    subcategory,
    lang == 'ru' ? 'uk' : 'ru',
    lang,
    false,
  );

  // Якщо в URL є brand-..., але бекенд не знайшов такий бренд — 404
  if (brandSlug && !realNameBrend) {
    return notFound();
  }

  const cleanBaseUrl = (process.env.NEXT_PUBLIC_BASE_URL || '').replace(/\/+$/, '');
  const cleanSlugPath = slugCopy.join('/');
  const pathWithPage = cleanSlugPath ? `/goods/${cleanSlugPath}/${page}` : `/goods/${page}`;

  const canonicalUrl = `${cleanBaseUrl}${lang === 'ru' ? '/ru' : ''}${pathWithPage}`;
  const uaUrl = `${cleanBaseUrl}${pathWithPage}`;
  const ruUrl = `${cleanBaseUrl}/ru${pathWithPage}`;

  const pageSuffixUa = page == 1 ? '' : ` — Сторінка ${page}`;
  const pageSuffixRu = page == 1 ? '' : ` — Страница ${page}`;

  let titles: { ua: string; ru: string };
  let descriptions: { ua: string; ru: string };
  let seoDescription: string | null = '';
  if (brandSlug && realNameBrend) {
    const isSubcategoryCombo = Boolean(selectSubcategory?.id);
    const comboType = isSubcategoryCombo ? 'subcategory_brand' : 'category_brand';
    const brendId = selectBrend?.id;

    seoDescription = await getSeoFilterDescription({
      type: comboType,
      lang: lang === 'ru' ? 'ru' : 'uk',
      categoryId: selectCategory?.id || null,
      subcategoryId: isSubcategoryCombo ? selectSubcategory?.id : null,
      brendId,
    });
  }

  if (selectSubcategory && realNameBrend) {
    titles = {
      ua: `${selectSubcategory.nameuk} ${realNameBrend} — купити в Україні | BayLap${pageSuffixUa}`,
      ru: `${selectSubcategory.nameru} ${realNameBrend} — купить в Украине | BayLap${pageSuffixRu}`,
    };
    descriptions = {
      ua: `${selectSubcategory.nameuk} ${realNameBrend} від інтернет-магазину BayLap. Великий асортимент, замовити продукцію у наявності з доставкою по всій Україні${pageSuffixUa}`,
      ru: `${selectSubcategory.nameru} ${realNameBrend} от интернет-магазина BayLap. Большой каталог, заказать продукцию в наличии с доставкой по всей Украине${pageSuffixRu}`,
    };
  } else if (selectCategory && !selectSubcategory && realNameBrend) {
    titles = {
      ua: `${selectCategory.nameuk} ${realNameBrend} — купити в Україні | BayLap${pageSuffixUa}`,
      ru: `${selectCategory.nameru} ${realNameBrend} — купить в Украине | BayLap${pageSuffixRu}`,
    };
    descriptions = {
      ua: `${selectCategory.nameuk} ${realNameBrend} від інтернет-магазину BayLap. Великий асортимент, замовити продукцію у наявності з доставкою по всій Україні${pageSuffixUa}`,
      ru: `${selectCategory.nameru} ${realNameBrend} от интернет-магазина BayLap. Большой каталог, заказать продукцию в наличии с доставкой по всей Украине${pageSuffixRu}`,
    };
  } else if (selectCategory && !selectSubcategory) {
    titles = {
      ua: `${selectCategory.nameuk} - купити в Україні за найкращою ціною | BayLap${pageSuffixUa}`,
      ru: `${selectCategory.nameru} - купить в Украине по лучшей цене | BayLap${pageSuffixRu}`,
    };
    descriptions = {
      ua: `${selectCategory.nameuk} від інтернет-магазину BayLap. Великий асортимент, замовити продукцію у наявності з доставкою по всій Україні${pageSuffixUa}`,
      ru: `${selectCategory.nameru} от интернет-магазина BayLap. Большой каталог, заказать продукцию в наличии с доставкой по всей Украине${pageSuffixRu}`,
    };
  } else if (selectSubcategory) {
    titles = {
      ua: `${selectSubcategory.nameuk} - купити в Україні за найкращою ціною | BayLap${pageSuffixUa}`,
      ru: `${selectSubcategory.nameru} - купить в Украине по лучшей цене | BayLap${pageSuffixRu}`,
    };
    descriptions = {
      ua: `${selectSubcategory.nameuk} від інтернет-магазину BayLap. Великий асортимент, замовити продукцію у наявності з доставкою по всій Україні${pageSuffixUa}`,
      ru: `${selectSubcategory.nameru} от интернет-магазина BayLap. Большой каталог, заказать продукцию в наличии с доставкой по всей Украине${pageSuffixRu}`,
    };
  } else {
    titles = {
      ua: `Каталог товарів | Baylap${pageSuffixUa}`,
      ru: `Каталог товаров | Baylap${pageSuffixRu}`,
    };
    descriptions = {
      ua: `Перегляньте сторінку ${page} каталогу товарів інтернет-магазину Baylap.${pageSuffixUa}`,
      ru: `Посмотрите страницу ${page} каталога товаров интернет-магазина Baylap.${pageSuffixRu}`,
    };
  }

  // Перевіряємо, чи немає зайвих query-параметрів (крім дозволених/порожніх) та чи не обрано 2+ бренди

  const hasMultipleBrands = (currentSearchParams.get('brend') || '').includes(',');
  const hasSingleBrandInQuery = Boolean(currentSearchParams.get('brend'));

  // Перелік query-параметрів, які забороняють індексацію (при потребі доповни своїми ключами фільтрів)
  const nonIndexableQueryKeys = ['brend', 'minPrice', 'maxPrice', 'priceFrom', 'priceTo'];

  // Або ще простіше: якщо є будь-які ключі в searchParams, крім дозволених
  const allowedQueryKeys = new Set<string>([]);
  const hasDisallowedQuery = Array.from(currentSearchParams.keys()).some(
    key => !allowedQueryKeys.has(key),
  );

  // Очищаємо копію параметрів від службового brendName для перевірки індексації
  const urlQueryParams = new URLSearchParams(currentSearchParams.toString());
  urlQueryParams.delete('brendName');

  // Додай сюди ключі фільтрів, які не мають індексуватися в query (наприклад: brend, ціна, характеристики)
  const nonIndexableKeys = [
    'country',
    'recognition',
    'brend',
    'isForMan',
    'linia',
    'minprice',
    'maxprice',
    'priceFrom',
    'priceTo',
    'sort',
  ];
  const hasNonIndexableParams = nonIndexableKeys.some(key => {
    const value = urlQueryParams.get(key);
    return value !== null && value !== '';
  });

  const isIndexAndFollow = !hasMultipleBrands && !hasNonIndexableParams;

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
    openGraph: {
      title: titles[lang] || titles.ua,
      description: seoDescription ? seoDescription : descriptions[lang] || descriptions.ua,
      url: canonicalUrl,
      type: 'website',
      siteName: 'Baylap',
    },
    robots: {
      index: isIndexAndFollow,
      follow: true,
      googleBot: {
        index: isIndexAndFollow,
        follow: true,
      },
    },
  };
}

const limit = 20;

// Оновлена функція getData для прийому searchParams
const getData = async (
  page: string,
  limit: number = 20,
  searchParams: URLSearchParams,
  category: string,
  subcategory: string,
  delLeng: 'uk' | 'ru',
  lang: Locale,
  isCatalog: boolean,
) => {
  try {
    // Формуємо рядок запиту з searchParams
    const queryParams = new URLSearchParams(searchParams);
    queryParams.set('page', page); // Встановлюємо поточну сторінку
    queryParams.set('limit', limit.toString()); // Встановлюємо ліміт
    if (category) queryParams.set('category', category);
    if (subcategory) queryParams.set('subcategory', subcategory);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_SERVER}goods/get?${queryParams.toString()}&delLeng=${delLeng}&isLeaveCategoryAndSubcategory=true`,
      { cache: 'no-cache' },
    );

    if (!res.ok) {
      return notFound();
    }
    const data = await res.json();
    const {
      filters,
      totalGoods,
      totalPages,
      realNameBrend,
      selectCategory,
      selectSubcategory,
      realDescriptionBrend,
    } = data;

    const goods = data.goods.map((x: any) => ({
      id: x.id,
      [`name${lang == 'ru' ? 'ru' : 'uk'}`]: x[`name${lang == 'ru' ? 'ru' : 'uk'}`],
      isDiscount: x.isDiscount,
      isBestseller: x.isBestseller,
      isNovetly: x.isNovetly,
      isHit: x.isHit,
      isFreeDelivery: x.isFreeDelivery,
      [`nameType${lang == 'ru' ? 'ru' : 'uk'}`]: x[`nameType${lang == 'ru' ? 'ru' : 'uk'}`],
      volumes: x.volumes.map((volume: any) => ({
        id: volume.id,
        nameVolume: volume.nameVolume,
        volume: volume.volume,
        price: volume.price,
        discount: volume.discount,
        priceWithDiscount: volume.priceWithDiscount,
        isAvailability: volume.isAvailability,
        url: volume.url,
        isFreeDelivery: volume.isFreeDelivery,
        art: volume.art,
        imgs: volume.imgs,
      })),
    }));
    return {
      filters,
      totalGoods,
      goods,
      totalPages,
      realNameBrend,
      selectCategory,
      selectSubcategory,
      realDescriptionBrend,
    };
  } catch (err) {
    console.error('Fetch error:', err);
    return { goods: [], totalGoods: 0, totalPages: 0, filters: {} }; // Повертаємо порожні дані у випадку помилки
  }
};

const Page = async ({ params, searchParams }: Props) => {
  const { slug, lang } = await params;
  const searchParams2 = await searchParams;

  if (slug.length === 0) {
    return notFound();
  } else if (isTheInt(slug[0]) && slug.length === 1) {
    return <SelectGoods params={{ lang: lang, id: slug[0] }} searchParams={{}} />;
  }

  const pageStr = slug.pop() as string;
  const { miniGoods } = await getDictionary(lang);
  const page = Number(pageStr);

  if (isNaN(page)) {
    return notFound();
  }

  // Перетворюємо searchParams в URLSearchParams для зручності
  const currentSearchParams = new URLSearchParams();
  for (const key in searchParams2) {
    const value = searchParams2[key];
    if (Array.isArray(value)) {
      value.forEach(v => currentSearchParams.append(key, v));
    } else if (value !== undefined) {
      currentSearchParams.set(key, value);
    }
  }

  // --- Розбір slug на category, subcategory та brandSlug (brand-*) ---
  let category = '';
  let subcategory = '';
  let brandSlug = '';

  const brandSegment = slug.find(s => s.startsWith('brand-'));
  if (brandSegment) {
    brandSlug = brandSegment.replace(/^brand-/, '');
  }

  // Сегменти шляху без префікса brand-
  const pathSegments = slug.filter(s => !s.startsWith('brand-'));

  if (pathSegments.length > 0) {
    category = pathSegments[0];
  }
  if (pathSegments.length > 1) {
    subcategory = pathSegments[1];
  }

  // Якщо в ЧПУ є бренд, передаємо його назву/url в запит для бекенду
  if (brandSlug) {
    currentSearchParams.set('brendName', brandSlug);
  }

  const {
    goods: data,
    totalGoods,
    totalPages,
    filters,
    selectCategory,
    selectSubcategory,
    selectBrend, // Очікуємо об'єкт бренду з getData, якщо прокинули
    realNameBrend,
  }: {
    goods: GoodInterface[];
    totalGoods: number;
    totalPages: number;
    filters: any;
    selectCategory?: any;
    selectSubcategory?: any;
    selectBrend?: any;
    realNameBrend?: string;
  } = await getData(
    pageStr,
    limit,
    currentSearchParams,
    category,
    subcategory,
    lang === 'ru' ? 'uk' : 'ru',
    lang,
    true,
  );

  const headersList = await headers();
  const userAgent = headersList.get('user-agent') || '';

  // Проста перевірка на мобільний пристрій
  const isMobile = /mobile|android|iphone|ipad|phone/i.test(userAgent);

  // Отримуємо SEO-опис комбінації ЛИШЕ якщо бренд дійсно вибрано в ЧПУ
  let seoDescription: string | null = null;
  // Шукаємо brendId з відповіді getData або з масиву брендів у filters за brandSlug
  const normalizedBrandSlug = brandSlug.toLowerCase();
  const brandFromFilters = Array.isArray(filters?.brends)
    ? filters.brends.find((b: any) => {
        const bUrl = b?.url ? String(b.url).toLowerCase() : '';
        const bNameSlug = b?.name ? String(b.name).trim().toLowerCase().replace(/\s+/g, '-') : '';
        return (
          bUrl === normalizedBrandSlug ||
          bNameSlug === normalizedBrandSlug ||
          String(b?.name || '').toLowerCase() === normalizedBrandSlug
        );
      })
    : null;

  const brendId = selectBrend?.id || filters?.selectedBrendId || brandFromFilters?.id || null;

  if (brandSlug && brendId) {
    const isSubcategoryCombo = Boolean(selectSubcategory?.id);
    const comboType = isSubcategoryCombo ? 'subcategory_brand' : 'category_brand';

    seoDescription = await getSeoFilterDescription({
      type: comboType,
      lang: lang === 'ru' ? 'ru' : 'uk',
      categoryId: selectCategory?.id || null,
      subcategoryId: isSubcategoryCombo ? selectSubcategory?.id : null,
      brendId,
    });
  }

  const plainSeoDesc = seoDescription
    ? seoDescription
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160)
    : '';

  const listUrles = [
    {
      name: lang === 'ru' ? 'каталог' : 'каталог',
      url: getLocalizedPath(`/goods/1`, lang),
    },
  ];

  if (selectCategory && selectCategory[`name${lang === 'ru' ? 'ru' : 'uk'}`]) {
    listUrles.push({
      name: selectCategory[`name${lang === 'ru' ? 'ru' : 'uk'}`],
      url: getLocalizedPath(`/${lang}/goods/${UkrToEng(selectCategory.nameru)}/1`, lang),
    });
  }

  if (selectSubcategory) {
    listUrles.push({
      name: selectSubcategory[`name${lang === 'ru' ? 'ru' : 'uk'}`],
      url: getLocalizedPath(
        `/${lang}/goods/${UkrToEng(selectCategory.nameru)}/${UkrToEng(selectSubcategory.nameru)}/1`,
        lang,
      ),
    });
  }
  if (realNameBrend) {
    listUrles.push({
      name: realNameBrend,
      url: ``,
    });
  }

  return (
    <div className="goods-container">
      <BreadCrumbs lang={lang} listUrles={listUrles} />
      <div className="goods-main">
        {/* Передаємо фільтри, отримані з бекенду, та поточні searchParams */}
        <Filters
          filters={filters}
          lang={lang}
          currentSearchParams={currentSearchParams}
          currentPathname={`/${lang}/goods/${slug.join('/')}`}
          isMob={isMobile}
        />
        <div className="sore-and-goods">
          {selectSubcategory ? (
            <h1>
              {selectSubcategory[`name${lang == 'ru' ? 'ru' : 'uk'}`]}
              {realNameBrend && ` ${realNameBrend}`}
            </h1>
          ) : selectCategory ? (
            <h1>
              {selectCategory[`name${lang == 'ru' ? 'ru' : 'uk'}`]}
              {realNameBrend && ` ${realNameBrend}`}
            </h1>
          ) : (
            <h1>{lang == 'ru' ? 'Каталог товаров' : 'Каталог товарів'}</h1>
          )}
          <Sort lang={lang} />
          <br />
          <ListGoods data={data} isFilter={true} lang={lang} dictionary={miniGoods} />
          {totalPages > 1 && (
            <MyPagination
              totalPages={totalPages}
              currentPage={parseInt(pageStr)}
              currentPathname={`/${lang}/goods/${slug.join('/')}`}
              currentSearchParams={currentSearchParams} // Передаємо очищені searchParams
              lang={lang}
            />
          )}
        </div>
      </div>
      {!seoDescription &&
        !selectSubcategory &&
        selectCategory &&
        !realNameBrend &&
        page == 1 &&
        selectCategory[`description${lang == 'ru' ? 'ru' : 'uk'}`] && (
          <div
            className="desc"
            dangerouslySetInnerHTML={{
              __html: selectCategory[`description${lang == 'ru' ? 'ru' : 'uk'}`],
            }}
          />
        )}
      {!realNameBrend &&
        selectSubcategory &&
        page == 1 &&
        selectSubcategory[`description${lang == 'ru' ? 'ru' : 'uk'}`] && (
          <div
            className="desc"
            dangerouslySetInnerHTML={{
              __html: selectSubcategory[`description${lang == 'ru' ? 'ru' : 'uk'}`],
            }}
          />
        )}
      {seoDescription && page == 1 && (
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
