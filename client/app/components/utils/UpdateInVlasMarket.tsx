import { $authHost } from '@/app/http'
import React from 'react'

const UpdateInVlasMarket = ({goodId}:{goodId:Number}) => {
  const click=async()=>{
    try{
      const confirmed = confirm("Ви впевнені, що хочете оновити цей товар?");

      if (!confirmed) return;
      const res=await $authHost.put('export/'+goodId);
      alert("Успішно додано");
      
    }catch(err){
      alert("Помилка, скоріш за все цей товар вже доданий або артикул зайнятий");
    }
  }
  return (
    <button onClick={click} style={{
                marginTop: '10px',
                padding: '8px 16px',
                backgroundColor: '#4da12f',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 600,
                transition: 'background-color 0.3s ease',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}>Оновити  ВласМаркет</button>
  )
}

export default UpdateInVlasMarket
