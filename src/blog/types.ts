export type BlogPost = {
  slug: string;
  title: string;
  summary: string;
  date: string;
  updated?: string;
  tags: string[];
  coverImage?: string;
  coverAlt?: string;
  draft?: boolean;
  devtoId?: number;
  canonicalUrl?: string;
  body: string;
  readingMinutes: number;
};
