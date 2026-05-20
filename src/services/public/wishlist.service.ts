const WISHLIST_KEY = 'pharmacy_user_wishlist';

const readWishlist = (): string[] => {
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeWishlist = (ids: string[]) => {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
};

export const wishlistService = {
  list() {
    return readWishlist();
  },
  has(productId: string) {
    return readWishlist().includes(productId);
  },
  add(productId: string) {
    const current = readWishlist();
    if (current.includes(productId)) return current;
    const next = [...current, productId];
    writeWishlist(next);
    return next;
  },
  remove(productId: string) {
    const next = readWishlist().filter((id) => id !== productId);
    writeWishlist(next);
    return next;
  },
};

