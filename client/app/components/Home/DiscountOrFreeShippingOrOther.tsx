'use client';
import React from 'react';
import './DiscountOrFreeShippingOrOther.scss';
import { useTranslation } from '@/context/TranslationProvider';
import { Locale } from '@/i18n.config';

type Props = {
  isDiscount: boolean;
  isFreeShipping: boolean;
  isBestseller: boolean; //Хит продаж
  isNovetly: boolean;
  isHit: boolean;
  lang:Locale
};

const DiscountOrFreeShippingOrOther = ({
  isDiscount,
  isBestseller,
  isFreeShipping,
  isNovetly,
  isHit,
  lang
}: Props) => {
  return (
    <div className="discount-or-free-container">
      {isFreeShipping && (
        <div style={{ backgroundColor: 'green' }} className="discount">
          {lang=='ru'?'Бесплатная доставка':'Безкоштовна доставка'}
        </div>
      )}
      {isDiscount && (
        <div style={{ backgroundColor: 'red' }} className="discount">
          {lang=='ru'?'Акции':'Акції'}
        </div>
      )}

      {isNovetly && (
        <div style={{ backgroundColor: 'red' }} className="discount">
          Новинка
        </div>
      )}
      {isHit && (
        <div style={{ backgroundColor: 'red' }} className="discount">
          Топ
        </div>
      )}
    </div>
  );
};

export default DiscountOrFreeShippingOrOther;
