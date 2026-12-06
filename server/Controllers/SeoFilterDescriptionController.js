const ErrorApi = require('../error/ErrorApi');
const { SeoFilterDescription: SeoFilterDescriptionModel } = require('../models/models');

const VALID_TYPES = ['category_brand', 'subcategory_brand', 'brand_linia'];

function normalizeComboPayload(body = {}) {
  const type = body.type;
  if (!VALID_TYPES.includes(type)) {
    return { error: 'Некоректний тип комбінації' };
  }

  const toIntOrNull = val => {
    if (val === null || val === undefined || val === '') return null;
    const parsed = parseInt(val, 10);
    return Number.isNaN(parsed) ? null : parsed;
  };

  let categoryId = toIntOrNull(body.categoryId);
  let subcategoryId = toIntOrNull(body.subcategoryId);
  let brendId = toIntOrNull(body.brendId);
  let liniaId = toIntOrNull(body.liniaId);

  if (type === 'category_brand') {
    if (!categoryId || !brendId) {
      return { error: 'Для "Категорія + бренд" обовʼязкові categoryId та brendId' };
    }
    subcategoryId = null;
    liniaId = null;
  } else if (type === 'subcategory_brand') {
    if (!subcategoryId || !brendId) {
      return { error: 'Для "Підкатегорія + бренд" обовʼязкові subcategoryId та brendId' };
    }
    liniaId = null;
  } else if (type === 'brand_linia') {
    if (!brendId || !liniaId) {
      return { error: 'Для "Бренд + лінійка" обовʼязкові brendId та liniaId' };
    }
    categoryId = null;
    subcategoryId = null;
  }

  const cleanHtml = html => {
    if (typeof html !== 'string') return null;
    const cleaned = html.replaceAll('<p><br></p>', '').trim();
    return cleaned.length > 0 ? cleaned : null;
  };

  return {
    data: {
      type,
      categoryId,
      subcategoryId,
      brendId,
      liniaId,
      descriptionuk: cleanHtml(body.descriptionuk),
      descriptionru: cleanHtml(body.descriptionru),
    },
  };
}

class SeoFilterDescription {
  static Upsert = async (req, res, next) => {
    try {
      const { error, data } = normalizeComboPayload(req.body);
      if (error) {
        return next(ErrorApi.badRequest(error));
      }

      const where = {
        type: data.type,
        categoryId: data.categoryId,
        subcategoryId: data.subcategoryId,
        brendId: data.brendId,
        liniaId: data.liniaId,
      };

      const existing = await SeoFilterDescriptionModel.findOne({ where });

      if (existing) {
        await existing.update({
          descriptionuk: data.descriptionuk,
          descriptionru: data.descriptionru,
        });
        return res.json(existing);
      }

      const created = await SeoFilterDescriptionModel.create(data);
      return res.status(201).json(created);
    } catch (err) {
      return next(ErrorApi.badRequest(err.message || err));
    }
  };

  static Find = async (req, res, next) => {
    try {
      const { type, categoryId, subcategoryId, brendId, liniaId } = req.query;
      if (!VALID_TYPES.includes(type)) {
        return next(ErrorApi.badRequest('Некоректний тип комбінації'));
      }

      const toIntOrNull = val => {
        if (val === undefined || val === null || val === '' || val === 'null') {
          return null;
        }
        const parsed = parseInt(val, 10);
        return Number.isNaN(parsed) ? null : parsed;
      };

      const where = {
        type,
        categoryId: toIntOrNull(categoryId),
        subcategoryId: toIntOrNull(subcategoryId),
        brendId: toIntOrNull(brendId),
        liniaId: toIntOrNull(liniaId),
      };

      const record = await SeoFilterDescriptionModel.findOne({ where });
      return res.json(record || null);
    } catch (err) {
      return next(ErrorApi.badRequest(err.message || err));
    }
  };

  static Delete = async (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        return next(ErrorApi.badRequest('Некоректний ID'));
      }

      const deleted = await SeoFilterDescriptionModel.destroy({ where: { id } });
      return res.json({ deleted: Boolean(deleted) });
    } catch (err) {
      return next(ErrorApi.badRequest(err.message || err));
    }
  };
}

module.exports = SeoFilterDescription;
