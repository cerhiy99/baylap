'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import './Brends.scss';
import UpSVG from '../../../assest/Filters/Up.svg';
import DownSVG from '../../../assest/Filters/Down.svg';
import { Locale } from '@/i18n.config';
import { sortSearchParams } from './SortSerchParams';
import { getLocalizedPath } from '../../utils/getLocalizedPath';
import { toSlug } from '../../utils/addittional';

type Brand = {
  id: number;
  name: string;
  url?: string;
  slug?: string;
};

type Props = {
  lang: Locale;
  realBrands: Brand[]; // Лінії, що приходять з бекенду
  currentSearchParams: URLSearchParams;
  brand?: string;
  currentPathname?: string;
  nameOpen: string;
  open: string;
  setOpen: any;
  isMob: boolean;
  isBrend?: boolean;
  linia?: string;
};

const Linies: React.FC<Props> = ({
  lang,
  realBrands,
  brand,
  currentPathname = '',
  nameOpen,
  open,
  setOpen,
  isMob,
  isBrend,
  currentSearchParams,
  linia,
}) => {
  const searchParams = useSearchParams();

  const [selectedBrands, setSelectedBrands] = useState<Record<number, boolean>>({});
  const [selectedLetter, setSelectedLetter] = useState<string>('');
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(true);
  const [isMobile, setIsMobile] = useState<boolean>(isMob);
  const scrollContainerRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setIsDropdownOpen(window.innerWidth >= 1024);
      setIsMobile(window.innerWidth < 1024);
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Синхронізація вибраних ліній з URL (?linia=... та ЧПУ /brands/{brand}/{linia}/...)
  useEffect(() => {
    const newSelectedState: Record<number, boolean> = {};
    realBrands.forEach(item => {
      newSelectedState[item.id] = false;
    });

    const currentLiniaIdsInUrl = searchParams.get('linia');

    // 1. Якщо передано linia з params (наприклад, "geo-vita" або ID)
    if (linia) {
      const normalizedParam = linia.toLowerCase();
      const foundByParam = realBrands.find(
        item =>
          String(item.id) === normalizedParam ||
          toSlug(item.name).toLowerCase() === normalizedParam ||
          item.name.trim().toLowerCase() === normalizedParam.replace(/-/g, ' '),
      );
      if (foundByParam) {
        newSelectedState[foundByParam.id] = true;
      }
    }

    // 2. Фолбек на сегмент у currentPathname, якщо linia не передана явно
    if (!linia && isBrend && brand) {
      const cleanPath = currentPathname.replace(/^\/(uk|ua|ru)(?=\/|$)/, '').replace(/\/\d+$/, '');
      const segments = cleanPath.split('/').filter(Boolean);
      const brandIndex = segments.indexOf(brand);

      if (brandIndex !== -1 && segments.length > brandIndex + 1) {
        const urlLiniaSlug = segments[brandIndex + 1].toLowerCase();
        const foundBySlug = realBrands.find(
          item => toSlug(item.name).toLowerCase() === urlLiniaSlug,
        );
        if (foundBySlug) {
          newSelectedState[foundBySlug.id] = true;
        }
      }
    }

    // 3. Query-параметр ?linia=1,2
    if (currentLiniaIdsInUrl) {
      const ids = currentLiniaIdsInUrl
        .split(',')
        .map(idStr => parseInt(idStr.trim(), 10))
        .filter(id => !isNaN(id) && realBrands.some(item => item.id === id));

      ids.forEach(id => {
        newSelectedState[id] = true;
      });
    }

    setSelectedBrands(newSelectedState);
  }, [searchParams, realBrands, currentPathname, isBrend, brand, linia]);

  // Чиста функція, яка повертає готовий URL для <Link href={...}>
  const buildLiniaUrl = (targetLinia: Brand): string => {
    const activeIds = Object.keys(selectedBrands)
      .filter(id => selectedBrands[parseInt(id, 10)])
      .map(id => parseInt(id, 10));

    const isCurrentlySelected = activeIds.includes(targetLinia.id);
    const newSearchParams = new URLSearchParams(searchParams.toString());
    newSearchParams.delete('linia');
    const queryString = sortSearchParams(newSearchParams).toString();
    const withQuery = queryString ? `?${queryString}` : '';

    if (isBrend || brand) {
      const baseBrandPath = `/brands/${brand}`;

      // Якщо вже вибрана 1 лінія на сторінці бренду:
      if (activeIds.length === 1) {
        // Клік по активній -> знімаємо вибір і повертаємо на /brands/{brand}/1
        if (isCurrentlySelected) {
          return getLocalizedPath(`${baseBrandPath}/1${withQuery}`, lang);
        }
        // Клік по іншій -> замінюємо стару лінію на нову в ЧПУ (без додавання в query)
        return getLocalizedPath(`${baseBrandPath}/${toSlug(targetLinia.name)}/1${withQuery}`, lang);
      }

      // Якщо жодна лінія ще не вибрана -> обираємо цю одну через ЧПУ
      if (activeIds.length === 0) {
        return getLocalizedPath(`${baseBrandPath}/${toSlug(targetLinia.name)}/1${withQuery}`, lang);
      }
    }

    // Звичайний режим (не isBrend або множинний вибір у query)
    const nextIds = isCurrentlySelected
      ? activeIds.filter(id => id !== targetLinia.id)
      : [...activeIds, targetLinia.id];

    const updatedParams = new URLSearchParams(searchParams.toString());
    if (nextIds.length > 0) {
      updatedParams.set('linia', nextIds.join(','));
    } else {
      updatedParams.delete('linia');
    }

    const updatedQuery = sortSearchParams(updatedParams).toString();
    const cleanCurrentPath = currentPathname.replace(/\/\d+$/, '');
    const prefixPath = brand ? `/brands/${brand}` : cleanCurrentPath;

    return getLocalizedPath(`${prefixPath}/1${updatedQuery ? `?${updatedQuery}` : ''}`, lang);
  };

  const toggleDropdown = () => {
    setIsDropdownOpen(prevState => !prevState);
    setOpen(nameOpen);
  };

  const dynamicAlphabet = useMemo(() => {
    const firstLetters = new Set<string>();
    realBrands.forEach(item => {
      const firstChar = item.name.trim().charAt(0);
      if (firstChar) {
        if (/\d/.test(firstChar)) {
          firstLetters.add('0-9');
        } else {
          firstLetters.add(firstChar.toUpperCase());
        }
      }
    });

    return Array.from(firstLetters).sort((a, b) => {
      if (a === '0-9') return 1;
      if (b === '0-9') return -1;
      return a.localeCompare(b, lang !== 'ru' ? 'uk' : 'en');
    });
  }, [realBrands, lang]);

  const sortedBrandsWithSelectedFirst = useMemo(() => {
    const selected = realBrands.filter(item => selectedBrands[item.id]);
    const unselected = realBrands.filter(item => !selectedBrands[item.id]);

    selected.sort((a, b) =>
      a.name.toLowerCase().localeCompare(b.name.toLowerCase(), lang !== 'ru' ? 'uk' : 'en'),
    );

    unselected.sort((a, b) => {
      const nameA = a.name.toLowerCase();
      const nameB = b.name.toLowerCase();
      if (/^\d/.test(nameA) && !/^\d/.test(nameB)) return 1;
      if (!/^\d/.test(nameA) && /^\d/.test(nameB)) return -1;
      return nameA.localeCompare(nameB, lang !== 'ru' ? 'uk' : 'en');
    });

    return [...selected, ...unselected];
  }, [realBrands, selectedBrands, lang]);

  const handleLetterClick = (letter: string) => {
    setSelectedLetter(letter);
    const list = scrollContainerRef.current;
    if (list) {
      let targetElement: HTMLElement | undefined;

      targetElement = Array.from(list.children).find(child => {
        const brandId = parseInt((child as HTMLElement).dataset.brandId || '', 10);
        if (isNaN(brandId) || selectedBrands[brandId]) return false;

        const brandNameElement = (child as HTMLElement).querySelector('.brand-name');
        if (!brandNameElement) return false;

        const brandName = brandNameElement.textContent?.trim() || '';
        if (!brandName) return false;

        const firstChar = brandName.charAt(0);
        if (letter === '0-9') return /\d/.test(firstChar);
        return firstChar.toUpperCase() === letter;
      }) as HTMLElement | undefined;

      if (!targetElement) {
        targetElement = Array.from(list.children).find(child => {
          const brandNameElement = (child as HTMLElement).querySelector('.brand-name');
          if (!brandNameElement) return false;

          const brandName = brandNameElement.textContent?.trim() || '';
          if (!brandName) return false;

          const firstChar = brandName.charAt(0);
          if (letter === '0-9') return /\d/.test(firstChar);
          return firstChar.toUpperCase() === letter;
        }) as HTMLElement | undefined;
      }

      if (targetElement) {
        list.scrollTo({
          top: (targetElement as HTMLElement).offsetTop - list.offsetTop - 2,
          behavior: 'smooth',
        });
      } else {
        list.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };
  const router = useRouter();

  return (
    <div className="brands-container">
      <div className="brands-header" onClick={toggleDropdown}>
        <span>{lang == 'ru' ? 'ЛИНИЯ' : 'ЛІНІЯ'}</span>
        <span className={`arrow-icon ${isDropdownOpen ? 'open' : ''}`}>
          {isDropdownOpen ? <UpSVG /> : <DownSVG />}
        </span>
      </div>
      <div
        style={{
          left: '15px',
          display: (isDropdownOpen && !isMobile) || nameOpen == open ? 'block' : 'none',
        }}
        className={isMobile ? 'dropdownFilterMobile dropdown' : ''}
      >
        {realBrands.length > 10 && (
          <div className="brands-alphabet">
            {dynamicAlphabet.map(letter => (
              <button
                key={letter}
                type="button"
                className={`alphabet-button ${selectedLetter === letter ? 'active' : ''}`}
                onClick={() => handleLetterClick(letter)}
              >
                {letter}
              </button>
            ))}
          </div>
        )}
        <ul className="brands-list filter-scroll" ref={scrollContainerRef}>
          {sortedBrandsWithSelectedFirst.map(item => {
            const href = buildLiniaUrl(item);
            let isChecked = selectedBrands[item.id] || false;
            if (!isChecked && linia) {
              isChecked = toSlug(item.name) == linia;
            }
            if (linia) {
              return (
                <li key={item.id} className="brand-item" data-brand-id={item.id}>
                  <Link
                    className="label"
                    href={href}
                    scroll={false}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      readOnly
                      tabIndex={-1}
                      style={{ display: 'none', pointerEvents: 'none' }}
                    />
                    <span className="custom-checkbox"></span>
                    <span className="brand-name">{item.name}</span>
                  </Link>
                </li>
              );
            } else {
              return (
                <li key={item.id} className="brand-item" data-brand-id={item.id}>
                  <label
                    onClick={() => router.push(href, { scroll: false })}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      readOnly
                      tabIndex={-1}
                      style={{ display: 'none', pointerEvents: 'none' }}
                    />
                    <span className="custom-checkbox"></span>
                    <span className="brand-name">{item.name}</span>
                  </label>
                </li>
              );
            }
          })}
        </ul>
      </div>
    </div>
  );
};

export default Linies;
