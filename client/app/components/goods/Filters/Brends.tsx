'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import './Brends.scss';
import UpSVG from '../../../assest/Filters/Up.svg';
import DownSVG from '../../../assest/Filters/Down.svg';
import { Locale } from '@/i18n.config';
import { sortSearchParams } from './SortSerchParams';
import { getLocalizedPath } from '../../utils/getLocalizedPath';

type Brand = {
  id: number;
  name: string;
  url?: string; // Slug для ЧПУ (наприклад: "barba-italiana" або "davroe")
};

type Props = {
  lang: Locale;
  realBrands: Brand[];
  currentSearchParams: URLSearchParams;
  currentPathname?: string;
  nameOpen: string;
  open: string;
  setOpen: any;
  isMob: boolean;
};

const Brands: React.FC<Props> = ({
  lang,
  realBrands,
  currentPathname = '',
  nameOpen,
  open,
  setOpen,
  isMob,
}) => {
  const router = useRouter();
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

  // Синхронізація вибраних брендів із URL (з query ?brend=... та з ЧПУ brand-*)
  useEffect(() => {
    const newSelectedState: Record<number, boolean> = {};
    realBrands.forEach(brand => {
      newSelectedState[brand.id] = false;
    });

    const currentBrandIdsInUrl = searchParams.get('brend');

    // 1. Пошук бренду в ЧПУ (brand-slug)
    const pathnameSegments = currentPathname.split('/').filter(Boolean);
    const brandSegment = pathnameSegments.find(s => s.startsWith('brand-'));

    if (brandSegment) {
      const urlSlug = brandSegment.replace(/^brand-/, '').toLowerCase();

      const foundBrand = realBrands.find(b => {
        // Нормалізуємо url та name бренда (замінюємо пробіли і дефіси для гнучкого порівняння)
        const brandUrl = b.url ? b.url.toLowerCase() : '';
        const normalizedName = b.name.toLowerCase().replace(/\s+/g, '-');

        return (
          brandUrl === urlSlug || normalizedName === urlSlug || b.name.toLowerCase() === urlSlug
        );
      });

      if (foundBrand) {
        newSelectedState[foundBrand.id] = true;
      }
    }

    // 2. Пошук брендів у query-параметрах ?brend=1,2,3
    if (currentBrandIdsInUrl) {
      const ids = currentBrandIdsInUrl
        .split(',')
        .map(idStr => parseInt(idStr.trim(), 10))
        .filter(id => !isNaN(id) && realBrands.some(b => b.id === id));

      ids.forEach(id => {
        newSelectedState[id] = true;
      });
    }

    setSelectedBrands(newSelectedState);
  }, [searchParams, realBrands, currentPathname]);

  const handleCheckboxChange = (brandId: number) => {
    const targetBrand = realBrands.find(b => b.id === brandId);
    if (!targetBrand) return;

    const activeBrandIds = Object.keys(selectedBrands)
      .filter(id => selectedBrands[parseInt(id, 10)])
      .map(id => parseInt(id, 10));

    const isCurrentlySelected = activeBrandIds.includes(brandId);

    // Очищаємо базовий pathname від старого /brand-*/ та номера сторінки /1
    const basePath = currentPathname.replace(/\/brand-[^/]+/, '').replace(/\/\d+$/, '');

    const newSearchParams = new URLSearchParams(searchParams.toString());

    // Випадок 1: на сторінці вже був 1 бренд у ЧПУ і клікнули на ІНШИЙ бренд -> замінюємо бренд у шляху
    const hasPathBrand = /\/brand-[^/]+/.test(currentPathname);
    if (!isCurrentlySelected && hasPathBrand && activeBrandIds.length === 1) {
      const nextSlug = targetBrand.url || targetBrand.name.toLowerCase().replace(/\s+/g, '-');

      newSearchParams.delete('brend');
      const queryString = sortSearchParams(newSearchParams).toString();
      const finalUrl = `${basePath}/brand-${nextSlug}/1${queryString ? `?${queryString}` : ''}`;

      router.push(getLocalizedPath(finalUrl, lang), { scroll: false });
      return;
    }

    // Стандартний перерахунок списку вибраних брендів
    const nextBrandIds = isCurrentlySelected
      ? activeBrandIds.filter(id => id !== brandId)
      : [...activeBrandIds, brandId];

    // Якщо в результаті рівно 1 бренд -> ЧПУ /brand-slug/1
    if (nextBrandIds.length === 1) {
      const singleBrand = realBrands.find(b => b.id === nextBrandIds[0]);
      const brandSlug = singleBrand?.url || singleBrand?.name.toLowerCase().replace(/\s+/g, '-');

      newSearchParams.delete('brend');
      const queryString = sortSearchParams(newSearchParams).toString();
      const finalUrl = `${basePath}/brand-${brandSlug}/1${queryString ? `?${queryString}` : ''}`;

      router.push(getLocalizedPath(finalUrl, lang), { scroll: false });
      return;
    }

    // Якщо 2+ брендів -> ?brend=id1,id2
    if (nextBrandIds.length > 1) {
      newSearchParams.set('brend', nextBrandIds.join(','));
    } else {
      newSearchParams.delete('brend');
    }

    const queryString = sortSearchParams(newSearchParams).toString();
    const finalUrl = `${basePath}/1${queryString ? `?${queryString}` : ''}`;

    router.push(getLocalizedPath(finalUrl, lang), { scroll: false });
  };

  const toggleDropdown = () => {
    setIsDropdownOpen(prevState => !prevState);
    setOpen(nameOpen);
  };

  const dynamicAlphabet = useMemo(() => {
    const firstLetters = new Set<string>();
    realBrands.forEach(brand => {
      const firstChar = brand.name.trim().charAt(0);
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
    const selected = realBrands.filter(brand => selectedBrands[brand.id]);
    const unselected = realBrands.filter(brand => !selectedBrands[brand.id]);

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

  return (
    <div className="brands-container">
      <div className="brands-header" onClick={toggleDropdown}>
        <span>БРЕНД</span>
        <span className={`arrow-icon ${isDropdownOpen ? 'open' : ''}`}>
          {isDropdownOpen ? <UpSVG /> : <DownSVG />}
        </span>
      </div>
      <div
        style={{
          left: '15px',
          display: (isDropdownOpen && !isMobile) || nameOpen === open ? 'block' : 'none',
        }}
        className={isMobile ? 'dropdownFilterMobile dropdown' : ''}
      >
        {realBrands.length > 10 && (
          <div className="brands-alphabet">
            {dynamicAlphabet.map(letter => (
              <button
                key={letter}
                className={`alphabet-button ${selectedLetter === letter ? 'active' : ''}`}
                onClick={() => handleLetterClick(letter)}
              >
                {letter}
              </button>
            ))}
          </div>
        )}
        <ul className="brands-list filter-scroll" ref={scrollContainerRef}>
          {sortedBrandsWithSelectedFirst.map(brand => (
            <li key={brand.id} className="brand-item" data-brand-id={brand.id}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  checked={selectedBrands[brand.id] || false}
                  onChange={() => handleCheckboxChange(brand.id)}
                  style={{ display: 'none' }}
                />
                <span className="custom-checkbox"></span>
                <span className="brand-name">{brand.name}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Brands;
