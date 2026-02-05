import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GardenError } from '@/components/GardenError';
import { GardenExplorer } from '@/components/GardenExplorer';
import { posterPreviewUrl } from '@/lib/cloudinary';
import { defaultMonth, getYearData, isValidUsername, parseMonth, parseYear } from '@/lib/data';
import { monthName } from '@/lib/stats';
import type { YearData } from '@/lib/types';

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ year?: string; month?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);
  const sp = await searchParams;
  const year = parseYear(sp.year);
  const month = parseMonth(sp.month);

  const title = month ? `${monthName(month)} ${year} garden for @${username}` : `@${username}'s garden`;
  const description = `A garden grown from @${username}'s GitHub activity: trees for repositories, flowers for active days, bees for bug fixes.`;
  const image = month ? posterPreviewUrl(username, year, month) : null;

  return {
    title,
    description,
    openGraph: { title, description, ...(image ? { images: [{ url: image, width: 1080, height: 1350 }] } : {}) },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function GardenPage({ params, searchParams }: Props) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);
  if (!isValidUsername(username)) notFound();

  const sp = await searchParams;
  const year = parseYear(sp.year);

  let data: YearData;
  try {
    data = await getYearData(username, year);
  } catch (error) {
    return <GardenError error={error} username={username} />;
  }

  const month = parseMonth(sp.month) ?? defaultMonth(data);
  const now = new Date();

  return (
    <GardenExplorer
      data={data}
      initialMonth={month}
      currentYear={now.getUTCFullYear()}
      currentMonth={now.getUTCMonth() + 1}
    />
  );
}
