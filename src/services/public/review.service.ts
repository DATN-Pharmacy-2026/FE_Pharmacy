export interface PublicReview {
  id: string;
  productId: string;
  userName: string;
  rating: number;
  content: string;
  createdAt: string;
}

const REVIEW_KEY = 'pharmacy_public_reviews';

const readAll = (): PublicReview[] => {
  try {
    const raw = localStorage.getItem(REVIEW_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeAll = (items: PublicReview[]) => {
  localStorage.setItem(REVIEW_KEY, JSON.stringify(items));
};

export const reviewService = {
  list(productId: string) {
    return readAll()
      .filter((item) => item.productId === productId)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },
  add(payload: Omit<PublicReview, 'id' | 'createdAt'>) {
    const next: PublicReview = {
      ...payload,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    const all = readAll();
    writeAll([next, ...all]);
    return next;
  },
  summary(productId: string) {
    const reviews = this.list(productId);
    if (!reviews.length) return { count: 0, avg: 0 };
    const avg = reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length;
    return { count: reviews.length, avg: Number(avg.toFixed(1)) };
  },
};

