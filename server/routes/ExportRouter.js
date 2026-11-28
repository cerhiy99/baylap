const ExportForVlasMarket = require('../Controllers/ExportForVlasMarket');
const IsAdminMiddleWare = require('../middleWare/IsAdminMiddleWare');

const router=require('express')();

router.post('/:id', IsAdminMiddleWare, ExportForVlasMarket.Export);
router.put('/:id', IsAdminMiddleWare, ExportForVlasMarket.Update);
router.post('/', IsAdminMiddleWare, ExportForVlasMarket.ExportMany);

module.exports=router;
