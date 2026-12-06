const SeoFilterDescriptionController = require('../Controllers/SeoFilterDescriptionController');
const router = require('express')();

// Отримати опис за комбінацією (для автопідстановки у формі адмінки)
router.get('/find', SeoFilterDescriptionController.Find);

// Створити або оновити опис для комбінації фільтрів
router.post('/upsert', SeoFilterDescriptionController.Upsert);

// Видалити опис за ID
router.delete('/:id', SeoFilterDescriptionController.Delete);

module.exports = router;
