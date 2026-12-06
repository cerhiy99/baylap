'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';

const GA_ID = 'G-E6NLPXJE38';

export default function GoogleAnalytics() {
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    // 1. Відсікаємо ботів за User-Agent та прапорцем webdriver
    const isBot =
      Boolean(navigator.webdriver) ||
      /bot|crawler|spider|meta-externalagent|facebookexternalhit|bingbot|googlebot|keenablebot/i.test(
        navigator.userAgent,
      );

    if (isBot) {
      return;
    }

    // 2. Ініціалізація тільки за реальною взаємодією користувача
    const triggerAnalytics = () => {
      setShouldLoad(true);
      cleanListeners();
    };

    const cleanListeners = () => {
      window.removeEventListener('scroll', triggerAnalytics);
      window.removeEventListener('mousemove', triggerAnalytics);
      window.removeEventListener('touchstart', triggerAnalytics);
      window.removeEventListener('keydown', triggerAnalytics);
    };

    window.addEventListener('scroll', triggerAnalytics, { once: true, passive: true });
    window.addEventListener('mousemove', triggerAnalytics, { once: true, passive: true });
    window.addEventListener('touchstart', triggerAnalytics, { once: true, passive: true });
    window.addEventListener('keydown', triggerAnalytics, { once: true, passive: true });

    // Фолбек: якщо користувач не рухає мишкою, але сторінка відкрита довше 4 секунд
    const fallbackTimer = setTimeout(() => {
      triggerAnalytics();
    }, 4000);

    return () => {
      cleanListeners();
      clearTimeout(fallbackTimer);
    };
  }, []);

  if (!shouldLoad) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script
        id="google-tags-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_ID}');
          `,
        }}
      />
    </>
  );
}
