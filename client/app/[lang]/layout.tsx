import { TranslationProvider } from '@/context/TranslationProvider';
import { Locale, i18n } from '@/i18n.config';
import Providers from '../store/providers';

type Params = Promise<{ lang: Locale }>;

export async function generateStaticParams() {
  return i18n.locales.map((locale) => ({ lang: locale }));
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params;
}) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;

  return (
    <html lang={lang == 'ru' ? lang : 'uk'}>
       <TranslationProvider lang={lang}>
          <Providers>
      {children}

          </Providers>
        </TranslationProvider>
    </html>
  );
}
