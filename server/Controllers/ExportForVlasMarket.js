const { default: axios } = require("axios");
const { Goods, Category, Subcategory, Brends, Volume, Img, Linia, CountryMade, ProductRecognition, Recognition } = require("../models/models");
const ErrorApi = require("../error/ErrorApi");
const { FixAndCleanImages, UpdateImage } = require("./ImageToFullName");
const ImageToFullName = require("./ImageToFullName");
const path = require("path");
const fs = require('fs');
const FormData = require("form-data");

const URL_FOR_EXPORT=process.env.URL_FOR_EXPORT;
const SYNC_SECRET_TOKEN=process.env.SYNC_SECRET_TOKEN;

class ExportForVlasMarket {
    static exportOne=async(goodsId)=>{
        try{

            const goods=await Goods.findOne({
                where:{id:goodsId},
                include:[{
                    model:Category,
                    attributes:['nameuk','nameru']
                },{
                    model:Subcategory,
                    attributes:['nameuk','nameru']
                },{
                    model:Brends,
                    attributes:['name']
                },{
                    model:Volume,
                    include:[{
                        model:Img
                    }]
                },{
                    model:Linia
                },{
                    model:CountryMade
                },{
                    model:ProductRecognition,
                    include:[{
                        model:Recognition
                    }]
                }
            ]
            })

            const imgsUrls = goods.volumes
                .flatMap(volume => volume.imgs.map(imgObj => ({img:imgObj.img,id:imgObj.id}))); 
                // .flatMap замінює комбінацію .map().flat() і робить код чистішим

            const formData = new FormData();

            // 2. Додаємо звичайні дані товару (перетворюємо об'єкт JSON у рядок)
            formData.append('goods_data', JSON.stringify(goods));

            // 3. Перебираємо шляхи, читаємо файли та додаємо у formData
            const staticDir = path.join(__dirname, '../static');

            for (let i = 0; i < imgsUrls.length; i++) {
                const relativePath = imgsUrls[i].img;
                const imgId = imgsUrls[i].id; // Забираємо ID картинки
                const fullImgPath = path.join(staticDir, relativePath);

                if (fs.existsSync(fullImgPath)) {
                    const fileStream = fs.createReadStream(fullImgPath);
                    
                    // Витягуємо оригінальне ім'я (наприклад, "krem.webp")
                    const originalFileName = path.basename(fullImgPath); 

                    // Комбінуємо: "42_krem.webp"
                    const customFileName = `${imgId}.webp`; 

                    // Передаємо у formData
                    formData.append('images'+imgId, fileStream, customFileName);
                } else {
                    console.warn(`Файл не знайдено: ${fullImgPath}`);
                }
            }



            return {status:true,formData};
        }catch(err){
            console.error('Помилка при відправці товара '+goodsId, err);
            return {status:false};
        }
    }
    static ExportMany = async (req, res, next) => {
        try {
            await ImageToFullName.UpdateImage();

            const { ides } = req.body;

            const results = [];

            for (const id of ides) {
                try {
                    const result = await this.exportOne(id);

                    if (!result.status) {
                        results.push({
                            id,
                            status: false,
                            error: 'Не вдалося сформувати FormData',
                        });
                        continue;
                    }

                    await axios.post(URL_FOR_EXPORT, result.formData, {
                        headers: {
                            'X-Sync-Token': SYNC_SECRET_TOKEN,
                            ...result.formData.getHeaders(),
                        },
                    });

                    results.push({
                        id,
                        status: true,
                    });
                } catch (err) {
                    console.error(`Помилка експорту товару ${id}:`, err);

                    results.push({
                        id,
                        status: false,
                        error: err.message,
                    });
                }
            }

            return res.json(results);
        } catch (err) {
            return next(ErrorApi.badRequest(err));
        }
    }

    static Export=async(req,res,next)=>{
        try{
            await ImageToFullName.UpdateImage();
            let { id } = req.params;
            const result=await this.exportOne(parseInt(id));
            if(result.status){
                console.log(result);
                await axios.post(URL_FOR_EXPORT, result.formData, {
                    headers: {
                        'X-Sync-Token': SYNC_SECRET_TOKEN,
                        ...result.formData.getHeaders(),
                    }
                });
                return res.json();
            }
            else return next(ErrorApi.badRequest(err));
        }catch(err){
            return next(ErrorApi.badRequest(err));
        }
    }

    static Update=async(req,res,next)=>{
        try{
            await ImageToFullName.UpdateImage();
            let { id } = req.params;
            const result=await this.exportOne(parseInt(id));
            if(result.status){
                console.log(result);
                await axios.put(URL_FOR_EXPORT, result.formData, {
                    headers: {
                        'X-Sync-Token': SYNC_SECRET_TOKEN,
                        ...result.formData.getHeaders(),
                    }
                });
                return res.json();
            }
            else return next(ErrorApi.badRequest(err));
        }catch(err){
            return next(ErrorApi.badRequest(err));
        }
    }
}

module.exports=ExportForVlasMarket;
