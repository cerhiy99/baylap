'use client';
import React, { useState, useEffect, useRef } from 'react';
import './Brends.scss';
import { useRouter, useSearchParams } from 'next/navigation';
import './Subcategories.scss';
import UpSVG from '../../../assest/Filters/Up.svg';
import DownSVG from '../../../assest/Filters/Down.svg';
import { Locale } from '@/i18n.config';
import { sortSearchParams } from './SortSerchParams';
import { getLocalizedPath } from '../../utils/getLocalizedPath';
import { UkrToEng } from '../../utils/UkrToEng';
import Link from 'next/link';

type Subcategory = {
  id: number;
  nameuk: string;
  nameru: string;
  categoryId: number;
};

type SubcategoriesProps = {
  listSubcategories: Subcategory[];
  currentSearchParams: URLSearchParams;
  lang: Locale;
  brand?: string;
  currentPathname?: string;
  nameOpen: string;
  open: string;
  setOpen: any;
  isMob: boolean;
};

const Subcategories: React.FC<SubcategoriesProps> = ({
  listSubcategories,
  lang,
  currentSearchParams,
  brand,
  currentPathname,
  nameOpen,
  open,
  setOpen,
  isMob,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const sortedSubcategories = [...listSubcategories].sort((a, b) => {
    const nameA = a.nameuk.toLowerCase();
    const nameB = b.nameuk.toLowerCase();
    if (/^\d/.test(nameA) && !/^\d/.test(nameB)) return 1;
    if (!/^\d/.test(nameA) && /^\d/.test(nameB)) return -1;
    return nameA.localeCompare(nameB, 'uk');
  });

  const [selectedSubcategories, setSelectedSubcategories] = useState<Record<number, boolean>>({});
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

  useEffect(() => {
    const currentSubcategoryIdsInUrl = searchParams.get('subcategory');
    const newSelectedState: Record<number, boolean> = {};

    listSubcategories.forEach((subcat) => {
      newSelectedState[subcat.id] = false;
    });

    if (currentSubcategoryIdsInUrl) {
      const ids = currentSubcategoryIdsInUrl
        .split(',')
        .map((idStr) => parseInt(idStr.trim()))
        .filter((id) => !isNaN(id) && listSubcategories.some((subcat) => subcat.id === id));

      ids.forEach((id) => {
        newSelectedState[id] = true;
      });
    }
    setSelectedSubcategories(newSelectedState);
  }, [searchParams, listSubcategories]);

  // Дублююча функція, яка генерує та повертає URL для SEO та посилань
  const getHandleCheckboxChange = (subcategoryId: number, subcategoryUrl: string) => {
    const newSearchParams = new URLSearchParams(searchParams.toString());
    let currentSubcategoryIds = searchParams.get('subcategory')
      ? searchParams
          .get('subcategory')!
          .split(',')
          .map((idStr) => parseInt(idStr.trim()))
          .filter((id) => !isNaN(id))
      : [];

    const isCurrentlySelected = currentSubcategoryIds.includes(subcategoryId);

    if (isCurrentlySelected) {
      currentSubcategoryIds = currentSubcategoryIds.filter((id) => id !== subcategoryId);
    } else {
      currentSubcategoryIds.push(subcategoryId);
    }

    if (currentSubcategoryIds.length > 0) {
      if (brand) {
        if (!searchParams.toString().includes('category')) {
          newSearchParams.set(
            'category',
            listSubcategories[0]?.categoryId.toString() || ''
          );
        }
        newSearchParams.set('subcategory', currentSubcategoryIds.join(','));
      }
    } else {
      newSearchParams.delete('subcategory');
    }

    if (brand) {
      return getLocalizedPath(
        `/${lang}/brands/${brand}/1?${sortSearchParams(newSearchParams).toString()}`,
        lang
      );
    }

    if (currentPathname) {
      const parts = currentPathname.split('/').filter(Boolean);
      const currentSubcategory = parts[3];

      // Створюємо копію масиву шляху для маніпуляцій
      const newParts = [...parts];

      if (currentSubcategory === subcategoryUrl) {
        newParts.splice(3, 1);
      } else if (currentSubcategory) {
        newParts[3] = subcategoryUrl;
      } else {
        newParts.push(subcategoryUrl);
      }

      const newPathname =
        '/' + newParts.join('/') + '/1?' + sortSearchParams(newSearchParams).toString();

      return getLocalizedPath(newPathname, lang);
    }

    return getLocalizedPath(`/${lang}/goods/1`, lang);
  };

  // Обробник кліку для уникнення дефолтної перезавантажувальної поведінки та виклику router.push
  const handleCheckboxChange = (subcategoryId: number, subcategoryUrl: string, e: React.MouseEvent) => {
    e.preventDefault();
    const targetUrl = getHandleCheckboxChange(subcategoryId, subcategoryUrl);
    router.push(targetUrl, { scroll: false });
  };

  const toggleDropdown = () => {
    setIsDropdownOpen((prevState) => !prevState);
    setOpen(nameOpen);
  };

  return (
    <div className="brands-container subcategories-container">
      <div
        style={{ minWidth: '90px' }}
        className="brands-header subcategories-header"
        onClick={toggleDropdown}
      >
        <span>{lang == 'ru' ? 'ПОДКАТЕГОРИЯ' : 'ПІДКАТЕГОРІЯ'}</span>
        <span className={`arrow-icon ${isDropdownOpen ? 'open' : ''}`}>
          {isDropdownOpen ? <UpSVG /> : <DownSVG />}
        </span>
      </div>
      <div
          style={{
              left: '5px',
              display: ((isDropdownOpen && !isMobile) || nameOpen == open) ? 'block' : 'none'
          }}
          className={isMobile ? 'dropdownFilterMobile dropdown' : ''}
      >
          <ul className="brands-list filter-scroll" ref={scrollContainerRef}>
              {sortedSubcategories.map((subcategory) => {
                  const subcategoryEngUrl = UkrToEng(subcategory.nameru);
                  const generatedHref = getHandleCheckboxChange(subcategory.id, subcategoryEngUrl);

                  return (
                      <li key={subcategory.id} className="subcategories-item">
                          <Link
                              href={generatedHref.endsWith('?') ? generatedHref.slice(0, -1) : generatedHref}
                              onClick={(e) => handleCheckboxChange(subcategory.id, subcategoryEngUrl, e)}
                              style={{ textDecoration: 'none', width: '100%' }}
                          >
                              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                  <input
                                      type="checkbox"
                                      checked={
                                          selectedSubcategories[subcategory.id] ||
                                          currentPathname?.includes(subcategoryEngUrl) ||
                                          false
                                      }
                                      readOnly
                                      style={{ display: 'none' }}
                                  />
                                  <span className="custom-checkbox"></span>
                                  <span className="subcategory-name">
                                      {lang !== 'ru' ? subcategory.nameuk : subcategory.nameru}
                                  </span>
                              </label>
                          </Link>
                      </li>
                  );
              })}
          </ul>
      </div>
    </div>
  );
};

export default Subcategories;
