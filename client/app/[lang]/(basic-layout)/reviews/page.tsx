import { Locale } from '@/i18n.config'
import { getDictionary } from '@/lib/dictionary'
import React from 'react'
import './Reviews.scss'
import GoogleSVG from '@/app/assest/Reviews/Google.svg'
import ClientRating from '@/app/components/Reviews/ClientRating'
import ListReviews from '@/app/components/Reviews/ListReviews'
import BreadCrumbs from '@/app/components/utils/BreadCrumbs'
import ReviewsSVG from '@/app/assest/Reviews/Reviews.svg'

const getData = async () => {
  const cid = '10328569292950230557'
  
  // Функція для створення запиту на конкретну сторінку пагінації
  const fetchPage = async (pageNumber: number) => {
    try {
      const res = await fetch('https://google.serper.dev/reviews', {
        method: 'POST',
        headers: {
          'X-API-KEY': process.env.SERPER_API_KEY || '',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cid,
          hl: 'uk',
          page: pageNumber // Запитуємо конкретну сторінку (1, 2 або 3)
        }),
        next: { revalidate: 3600 * 24 } // Кешуємо кожну сторінку на добу
      })
      
      if (!res.ok) return null
      return await res.json()
    } catch (e) {
      return null
    }
  }

  try {
    // Робимо 3 запити одночасно (сторінки 1, 2, 3), щоб отримати до 30-60 відгуків
    const [page1, page2, page3] = await Promise.all([
      fetchPage(1),
      fetchPage(2),
      fetchPage(3)
    ])

    // Об'єднуємо масиви відгуків з усіх сторінок
    const rawReviews = [
      ...(page1?.reviews || []),
      ...(page2?.reviews || []),
      ...(page3?.reviews || [])
    ]
    console.log(4348423492349,rawReviews);
    // Мапимо об'єднаний список відгуків під ваш інтерфейс
    const mappedReviews = rawReviews.map((rev: any) => ({
      author_name: rev.user?.name || 'Покупець',
      author_url: rev.link || '#',
      language: 'uk',
      original_language: 'uk',
      profile_photo_url: rev.user?.thumbnail || 'https://lh3.googleusercontent.com/a/default-user-proxy',
      rating: parseInt(rev.rating) || 5,
      relative_time_description: rev.date || 'Нещодавно',
      text: rev.snippet || '',
      time: rev.isoDate ? Math.floor(Date.parse(rev.isoDate) / 1000) : Math.floor(Date.now() / 1000),
      translated: false
    }))

    // Видаляємо дублікати, якщо Google раптом продублював відгуки на стику сторінок
    const uniqueReviews = mappedReviews.filter(
      (value, index, self) => index === self.findIndex((t) => t.text === value.text && t.author_name === value.author_name)
    )

    // Загальний рейтинг та кількість беремо з першої сторінки
    const averageRating = page1?.place_info?.rating || 5.0
    const ratingCount = page1?.place_info?.ratingCount || uniqueReviews.length

    return {
      averageRating: parseFloat(averageRating),
      ratingCount: parseInt(ratingCount), // Загальна кількість з Google (наприклад, 26)
      reviews: uniqueReviews // Тут уже буде повний список (усі 26 ваших відгуків)
    }

  } catch (error) {
    console.error('Помилка пагінації Serper Reviews:', error)
    return { averageRating: 5.0, ratingCount: 0, reviews: [] }
  }
}

const page = async ({ params }: { params: Promise<{ lang: Locale }> }) => {
  const {lang}=await params;
  //const { averageRating, reviews } = await getData()

  return (
    
    <div className="reviews-container">
      {lang=='ru'?  
      <>
        <script src="https://elfsightcdn.com/platform.js" async></script>
        <div className="elfsight-app-0e08277a-a087-4408-9432-36a8175f8e7e" data-elfsight-app-lazy></div>
      </>:<>
        <script src="https://elfsightcdn.com/platform.js" async></script>
        <div className="elfsight-app-c747cbc9-3bf9-4013-9408-87c194c69a45" data-elfsight-app-lazy></div>
      </>}
    </div>
  )
}

export default page