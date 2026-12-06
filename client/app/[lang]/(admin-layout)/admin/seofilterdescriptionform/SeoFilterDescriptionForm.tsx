'use client';

import React, { useEffect, useState } from 'react';
import { $authHost } from '@/app/http';
import MyJoditEditor from '@/app/components/utils/MyJoditReact';
import './SeoFilterDescription.scss';

type ComboType = 'category_brand' | 'subcategory_brand' | 'brand_linia';

interface OptionItem {
  id: number | string;
  name?: string;
  nameuk?: string;
  nameru?: string;
}

export default function SeoFilterDescriptionForm() {
  const [type, setType] = useState<ComboType>('category_brand');

  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [subcategories, setSubcategories] = useState<OptionItem[]>([]);
  const [brends, setBrends] = useState<OptionItem[]>([]);
  const [linias, setLinias] = useState<OptionItem[]>([]);

  const [categoryId, setCategoryId] = useState<string>('');
  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [brendId, setBrendId] = useState<string>('');
  const [liniaId, setLiniaId] = useState<string>('');

  const [descriptionuk, setDescriptionuk] = useState<string>('');
  const [descriptionru, setDescriptionru] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [catRes, brendRes, liniaRes]: any[] = await Promise.all([
          $authHost.get('category/get'),
          $authHost.get('brend/get'),
          $authHost.get('goods/getLinia'),
        ]);

        setCategories(
          (catRes.data?.res || []).sort((a: any, b: any) =>
            (a.nameru || '').localeCompare(b.nameru || '', 'ru'),
          ),
        );
        setBrends(
          (Array.isArray(brendRes.data) ? brendRes.data : []).sort((a: any, b: any) =>
            (a.name || '').localeCompare(b.name || ''),
          ),
        );
        setLinias(
          (Array.isArray(liniaRes.data) ? liniaRes.data : []).sort((a: any, b: any) =>
            (a.name || '').localeCompare(b.name || ''),
          ),
        );
      } catch (err) {
        console.error('Error loading dictionaries:', err);
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (!categoryId) {
      setSubcategories([]);
      setSubcategoryId('');
      return;
    }

    const loadSubcategories = async () => {
      try {
        const subRes: any = await $authHost.get(`subcategory/get?categoryId=${categoryId}`);
        setSubcategories(
          (subRes.data?.res || []).sort((a: any, b: any) =>
            (a.nameru || '').localeCompare(b.nameru || '', 'ru'),
          ),
        );
      } catch (err) {
        console.error('Error loading subcategories:', err);
      }
    };
    loadSubcategories();
  }, [categoryId]);

  useEffect(() => {
    const fetchExisting = async () => {
      setStatusMessage('');
      const params: Record<string, string> = { type };

      if (type === 'category_brand') {
        if (!categoryId || !brendId) {
          setDescriptionuk('');
          setDescriptionru('');
          return;
        }
        params.categoryId = categoryId;
        params.brendId = brendId;
      }

      if (type === 'subcategory_brand') {
        if (!subcategoryId || !brendId) {
          setDescriptionuk('');
          setDescriptionru('');
          return;
        }
        params.categoryId = categoryId;
        params.subcategoryId = subcategoryId;
        params.brendId = brendId;
      }

      if (type === 'brand_linia') {
        if (!brendId || !liniaId) {
          setDescriptionuk('');
          setDescriptionru('');
          return;
        }
        params.brendId = brendId;
        params.liniaId = liniaId;
      }

      try {
        const res: any = await $authHost.get('seo-filter-description/find', {
          params,
        });
        if (res.data) {
          setDescriptionuk(res.data.descriptionuk || '');
          setDescriptionru(res.data.descriptionru || '');
        } else {
          setDescriptionuk('');
          setDescriptionru('');
        }
      } catch {
        setDescriptionuk('');
        setDescriptionru('');
      }
    };

    fetchExisting();
  }, [type, categoryId, subcategoryId, brendId, liniaId]);

  const handleTypeChange = (nextType: ComboType) => {
    setType(nextType);
    setSubcategoryId('');
    setLiniaId('');
    setDescriptionuk('');
    setDescriptionru('');
    setStatusMessage('');
  };

  const handleEditorChange = (newContent: string, fieldName?: string) => {
    if (fieldName === 'descriptionuk') {
      setDescriptionuk(newContent);
    } else if (fieldName === 'descriptionru') {
      setDescriptionru(newContent);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setStatusMessage('');

    const payload = {
      type,
      categoryId:
        type === 'category_brand' || type === 'subcategory_brand'
          ? Number(categoryId) || null
          : null,
      subcategoryId: type === 'subcategory_brand' ? Number(subcategoryId) || null : null,
      brendId: Number(brendId) || null,
      liniaId: type === 'brand_linia' ? Number(liniaId) || null : null,
      descriptionuk: descriptionuk.replaceAll('<p><br></p>', '').trim(),
      descriptionru: descriptionru.replaceAll('<p><br></p>', '').trim(),
    };

    try {
      await $authHost.post('seo-filter-description/upsert', payload);
      setStatusMessage('Опис збережено');
    } catch (err) {
      console.error('Error saving SEO description:', err);
      setStatusMessage('Помилка при збереженні');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="seo-filter-form" onSubmit={handleSubmit}>
      <h2 className="seo-filter-title">SEO-опис для комбінації фільтрів</h2>

      <div className="field-group">
        <label htmlFor="seo-combo-type">Тип комбінації</label>
        <select
          id="seo-combo-type"
          className="input"
          value={type}
          onChange={e => handleTypeChange(e.target.value as ComboType)}
        >
          <option value="category_brand">Категорія + бренд</option>
          <option value="subcategory_brand">Підкатегорія + бренд</option>
          <option value="brand_linia">Бренд + лінійка</option>
        </select>
      </div>

      {(type === 'category_brand' || type === 'subcategory_brand') && (
        <div className="field-group">
          <label htmlFor="seo-category">Категорія</label>
          <select
            id="seo-category"
            className="input"
            value={categoryId}
            onChange={e => {
              setCategoryId(e.target.value);
              setSubcategoryId('');
            }}
            required
          >
            <option value="">Оберіть категорію</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.nameuk} ({cat.nameru})
              </option>
            ))}
          </select>
        </div>
      )}

      {type === 'subcategory_brand' && (
        <div className="field-group">
          <label htmlFor="seo-subcategory">Підкатегорія</label>
          <select
            id="seo-subcategory"
            className="input"
            value={subcategoryId}
            onChange={e => setSubcategoryId(e.target.value)}
            disabled={!categoryId}
            required
          >
            <option value="">Оберіть підкатегорію</option>
            {subcategories.map(sub => (
              <option key={sub.id} value={sub.id}>
                {sub.nameuk} ({sub.nameru})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="field-group">
        <label htmlFor="seo-brend">Бренд</label>
        <select
          id="seo-brend"
          className="input"
          value={brendId}
          onChange={e => setBrendId(e.target.value)}
          required
        >
          <option value="">Оберіть бренд</option>
          {brends.map(b => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {type === 'brand_linia' && (
        <div className="field-group">
          <label htmlFor="seo-linia">Лінійка</label>
          <select
            id="seo-linia"
            className="input"
            value={liniaId}
            onChange={e => setLiniaId(e.target.value)}
            required
          >
            <option value="">Оберіть лінійку</option>
            {linias.map(l => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <h3 className="sub-title">Опис українською (UK)</h3>
      <div className="field-group">
        <MyJoditEditor
          name="descriptionuk"
          placeholder="Введіть SEO-опис українською..."
          value={descriptionuk}
          setValue={handleEditorChange}
        />
      </div>

      <h3 className="sub-title">Опис російською (RU)</h3>
      <div className="field-group">
        <MyJoditEditor
          name="descriptionru"
          placeholder="Введите SEO-описание на русском..."
          value={descriptionru}
          setValue={handleEditorChange}
        />
      </div>

      <button type="submit" className="but" disabled={isSaving}>
        {isSaving ? 'Збереження...' : 'Зберегти опис'}
      </button>

      {statusMessage && <p className="status-message">{statusMessage}</p>}
    </form>
  );
}
