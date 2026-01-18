import { Outfit } from 'next/font/google';
import Providers from '@/components/Providers';
import './globals.css';

const outfit = Outfit({ subsets: ['latin'] });

export const metadata = {
  title: 'Meal Master - Your Personal Nutrition Guide',
  description: 'Track your meals, calculate TDEE, and reach your health goals with AI-powered nutrition tracking.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={outfit.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
