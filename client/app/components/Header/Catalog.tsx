import React, { useState } from 'react';
import './Catalog.scss';
import CatalogSVG from '../../assest/Header/Catalog.svg';
import RightSVG from '../../assest/Header/Right.svg';
import { Locale } from '@/i18n.config';
import Image from 'next/image';
import SvgIcon from './SvgIcon';
import Link from 'next/link';
import { getLocalizedPath } from '../utils/getLocalizedPath';
import { UkrToEng } from '../utils/UkrToEng';
import { useRouter } from 'next/navigation';

interface SubcategoryInterface {
  id: number;
  nameuk: string;
  nameru: string;
  img: string | null;
  createdAt: string;
  updatedAt: string;
  categoryId: number;
}

interface CategoryInterface {
  id: number;
  nameuk: string;
  nameru: string;
  svg: string;
  createdAt: string;
  updatedAt: string;
  subcategories: SubcategoryInterface[];
}

type Props = {
  dictionary: any;
  lang: Locale;
  catalog: CategoryInterface[] | null;
};

const Catalog = ({ lang, dictionary, catalog }: Props) => {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  // За замовчуванням перша категорія активна
  const [selectCategory, setSelectCategory] = useState<number>(
    catalog?.[0]?.id || 0
  );
  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const router=useRouter()


  return (
    <>
      {isHovered && <div className="calalog-beck" />}
      <div className="catalog-container" onMouseLeave={handleMouseLeave}>
        <div onMouseEnter={handleMouseEnter} className="catalog-title">
          <CatalogSVG /> {dictionary.title}
        </div>

        {/* 
          Блок dropdown завжди повністю присутній в DOM для SEO. 
          Клас 'visible' контролює лише візуальний показ через CSS. 
        */}
        <div className={`dropdown-container ${isHovered ? 'visible' : ''}`}>
          <div className="dropdown">
            <div className="list-category">
              {catalog.map((x: any) => {
                const categoryPath = getLocalizedPath(`/${lang}/goods/${UkrToEng(x.nameru)}/1`, lang);
                return (
                  <Link
                    key={x.id}
                    href={categoryPath}
                    className={`category ${selectCategory === x.id ? 'active' : ''}`}
                    onMouseEnter={() => setSelectCategory(x.id)}
                    onClick={() => setIsHovered(false)}
                  >
                    <div className="svg-with-name">
                      <SvgIcon url={process.env.NEXT_PUBLIC_SERVER + x.svg} />
                      <p>{lang == 'ru' ? x.nameru : x.nameuk}</p>
                    </div>
                    <div className="right">
                      <RightSVG />
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Рендеримо підкатегорії для ВСІХ категорій одночасно, але показуємо лише активну через CSS */}
            <div className="subcategory-details-container">
              {catalog.map((category: any) => {
                const isCurrentCategory = category.id === selectCategory;
                const sortedSubcategories = [...category.subcategories].sort((a: any, b: any) =>
                  a[`name${lang == 'ru' ? 'ru' : 'uk'}`].localeCompare(
                    b[`name${lang == 'ru' ? 'ru' : 'uk'}`]
                  )
                );

                return (
                  <div
                    key={`sub-container-${category.id}`}
                    className={`subcategory-details-wrapper ${isCurrentCategory ? 'active' : ''}`}
                  >
                    <div className="subcategory-details">
                      {sortedSubcategories.map((categoryTitle: any) => {
                        const subcategoryPath = getLocalizedPath(
                          `/${lang}/goods/${UkrToEng(category.nameru)}/${UkrToEng(categoryTitle.nameru)}/1`,
                          lang
                        );

                        return (
                          <div
                            key={`title-${categoryTitle.id}`}
                            onClick={()=>{router.push(subcategoryPath);setIsHovered(false);}}
                            className="list-category-title"
                          >
                            <div className="title-list-category-title">
                              {categoryTitle && categoryTitle?.img && (
                                <Image
                                  src={process.env.NEXT_PUBLIC_SERVER + categoryTitle.img}
                                  alt={lang == 'ru' ? categoryTitle.nameru : categoryTitle.nameuk}
                                  width={30}
                                  height={30}
                                  style={{ objectFit: 'contain' }}
                                />
                              )}
                              <span>
                                {lang == 'ru' ? categoryTitle.nameru : categoryTitle.nameuk}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Catalog;
