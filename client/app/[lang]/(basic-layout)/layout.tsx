import { Locale } from '@/i18n.config';

import Header from '@/app/components/Header/Header';
import Footer from '@/app/components/Footer/Footer';
import GoogleAnalytics from '../GoogleAnalytics';
import { TranslationProvider } from '@/context/TranslationProvider';
import Providers from '@/app/store/providers';

type Params = Promise<{ lang: Locale }>;


export async function generateMetadata() {
  const baseUrl=process.env.NEXT_PUBLIC_BASE_URL;
  return {
   metadataBase:baseUrl
  }
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params; // Тепер це чистий Promise
}) {
  const { lang } = await params;
  return (
    <>
     <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Roboto:wght@100;300;400;500;700;900&display=swap"
        />
        <GoogleAnalytics />
      </head>
      <body>
       
              <header>
                <Header lang={lang} />
              </header>
              <main>{children}</main>
              <footer>
                <Footer lang={lang} />
              </footer>
      </body>
    
    </>
  );
}
