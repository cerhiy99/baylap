'use client';

import React, { useState } from 'react';
import { Locale } from '@/i18n.config';
import { $authHost } from '@/app/http';
import { useTranslation } from '@/context/TranslationProvider';
import { useDispatch } from 'react-redux';
import { initialize } from '@/app/store/reducers/userReducers';

interface ChangePasswordProps {
  lang: Locale;
}

const ChangePassword = ({ lang }: ChangePasswordProps) => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const dispatch=useDispatch();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!oldPassword || !newPassword) {
      alert(
        lang == 'ru'
          ? 'Заполните все поля'
          : 'Заповніть усі поля'
      );
      return;
    }

    try {
      setIsLoading(true);

      const res = await $authHost.post('user/change-password', {
        oldPassword,
        newPassword,
      });
      localStorage.setItem('token', res.data.token);
      dispatch(initialize());

      if (res.status === 200) {
        alert(
          lang == 'ru'
            ? 'Пароль успешно изменён'
            : 'Пароль успішно змінено'
        );

        setOldPassword('');
        setNewPassword('');
      }
    } catch (error: any) {
      console.error('Change password error:', error);

      alert(
        error?.response?.data?.message ||
          (lang == 'ru'
            ? 'Ошибка при изменении пароля'
            : 'Помилка при зміні паролю')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const {t}=useTranslation();

  return (
    <form onSubmit={handleSubmit}>
      <h2>
        {lang == 'ru' ? 'Смена пароля' : 'Зміна паролю'}
      </h2>

      <div className="page-form__line">
        <div className="form-group">
          <label htmlFor="oldPass">
            {lang == 'ru' ? 'Старый пароль' : 'Старий пароль'}
          </label>

          <input
            id="oldPass"
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="newPass">
            {lang == 'ru' ? 'Новый пароль' : 'Новий пароль'}
          </label>

          <input
            id="newPass"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
      </div>

      <div className="button__container">
        <button type="submit" disabled={isLoading}>
          {isLoading
            ? lang == 'ru'
              ? 'Сохранение...'
              : 'Збереження...'
            : t('personalPage.saveButton')}
        </button>
      </div>
    </form>
  );
};

export default ChangePassword;
