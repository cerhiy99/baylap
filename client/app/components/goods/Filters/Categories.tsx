'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import './Brends.scss';
import './Categories.scss';
import UpSVG from '../../../assest/Filters/Up.svg';
import DownSVG from '../../../assest/Filters/Down.svg';
import { Locale } from '@/i18n.config';
import { sortSearchParams } from './SortSerchParams';
import { getLocalizedPath } from '../../utils/getLocalizedPath';
import { UkrToEng } from '../../utils/UkrToEng';
import Link from 'next/link';

type Category = {
  id: number;
  nameuk: string;
  nameru: string;
  brand?: string;
  url: string;
};

type CategoriesProps = {
  listCategories: Category[];
  currentSearchParams: URLSearchParams;
  lang: Locale;
  brand?: string;
  currentPathname?: string;
  nameOpen: string;
  open: string;
  setOpen: any;
  isMob: boolean;
};

const Categories: React.FC<CategoriesProps> = ({
  listCategories,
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

  const sortedCategories = [...listCategories].sort((a, b) => {
    const nameA = a.nameuk.toLowerCase();
    const nameB = b.nameuk.toLowerCase();
    if (/^\d/.test(nameA) && !/^\d/.test(nameB)) return 1;
    if (!/^\d/.test(nameA) && /^\d/.test(nameB)) return -1;
    return nameA.localeCompare(nameB, 'uk');
  });

  const [selectedCategories, setSelectedCategories] = useState<Record<number, boolean>>({});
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
    const currentCategoryIdInUrl = searchParams.get('category');
    const newSelectedState: Record<number, boolean> = {};

    listCategories.forEach((cat) => {
      newSelectedState[cat.id] = false;
    });

    if (currentCategoryIdInUrl) {
      const id = parseInt(currentCategoryIdInUrl);
      if (!isNaN(id) && listCategories.some((cat) => cat.id === id)) {
        newSelectedState[id] = true;
      }
    }
    setSelectedCategories(newSelectedState);
  }, [searchParams, listCategories]);

  // Дублююча функція, яка генерує та повертає URL для SEO та посилань
  const getHandleCheckboxChange = (categoryId: number, categoryUrl: string) => {
    const newSearchParams = new URLSearchParams(searchParams.toString());
    const currentSelectedCategoryInUrl = searchParams.get('category');
    const isThisCategoryCurrentlySelected =
      currentSelectedCategoryInUrl === categoryId.toString() ||
      currentPathname?.includes(categoryUrl);

    if (isThisCategoryCurrentlySelected) {
      newSearchParams.delete('category');
      newSearchParams.delete('subcategory');
    } else {
      if (brand) newSearchParams.set('category', categoryId.toString());
      newSearchParams.delete('subcategory');
    }

    if (brand) {
      return getLocalizedPath(
        `/${lang}/brands/${brand}/1?${sortSearchParams(newSearchParams).toString()}`,
        lang
      );
    } else {
      if (isThisCategoryCurrentlySelected) {
        return getLocalizedPath(
          `/${lang}/goods/1?${sortSearchParams(newSearchParams).toString()}`,
          lang
        );
      } else {
        return getLocalizedPath(
          `/${lang}/goods/${categoryUrl}/1?${sortSearchParams(newSearchParams).toString()}`,
          lang
        );
      }
    }
  };

  // Обробник для кліку (викликає навігацію через router.push зі збереженням скролу)
  const handleCheckboxChange = (categoryId: number, categoryUrl: string, e: React.MouseEvent) => {
    e.preventDefault(); // Запобігаємо стандартній перезавантажувальній поведінці браузера
    const targetUrl = getHandleCheckboxChange(categoryId, categoryUrl);
    router.push(targetUrl, { scroll: false });
  };

  const toggleDropdown = () => {
    setIsDropdownOpen((prevState) => !prevState);
    setOpen(nameOpen);
  };

  return (
    <div className="brands-container categories-container">
      <div
        style={{ minWidth: '90px' }}
        className="brands-header categories-header"
        onClick={toggleDropdown}
      >
        <span>{lang == 'ru' ? 'КАТЕГОРИЯ' : 'КАТОРІЯ'}</span>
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
              {sortedCategories.map((category) => {
                  const categoryEngUrl = UkrToEng(category.nameru);
                  const generatedHref = getHandleCheckboxChange(category.id, categoryEngUrl);

                  return (
                      <li key={category.id} className="category-item">
                          <Link
                              href={generatedHref.endsWith('?') ? generatedHref.slice(0, -1) : generatedHref}
                              onClick={(e) => handleCheckboxChange(category.id, categoryEngUrl, e)}
                              style={{ textDecoration: 'none', width: '100%' }}
                          >
                              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                  <input
                                      type="checkbox"
                                      checked={
                                          selectedCategories[category.id] ||
                                          currentPathname?.includes(categoryEngUrl) ||
                                          false
                                      }
                                      readOnly
                                      style={{ display: 'none' }}
                                  />
                                  <span className="custom-checkbox"></span>
                                  <span className="category-name">
                                      {lang !== 'ru' ? category.nameuk : category.nameru}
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

export default Categories;
