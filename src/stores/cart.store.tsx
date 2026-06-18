import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cartApi } from '@services/commerce/commerce.api';
import type { Cart } from '@services/commerce/commerce.types';

interface CartContextValue {
  itemCount: number;
  cart: Cart | null;
  refreshCart: () => Promise<void>;
  setCartFromResponse: (cart: Cart) => void;
  clearCartState: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [itemCount, setItemCount] = useState(0);
  const [cart, setCart] = useState<Cart | null>(null);
  const hasInitializedRef = useRef(false);
  const inFlightRefreshRef = useRef<Promise<void> | null>(null);

  const applyCart = useCallback((data: Cart) => {
    const count = (data.items ?? []).reduce(
      (total, item) => total + Number(item.quantity ?? 0),
      0,
    );
    setItemCount(count);
    setCart(data);
  }, []);

  const refreshCart = useCallback(async () => {
    if (inFlightRefreshRef.current) {
      return inFlightRefreshRef.current;
    }

    const task = (async () => {
      try {
        const data = await cartApi.getCurrent();
        applyCart(data);
      } catch {
        setItemCount(0);
        setCart(null);
      } finally {
        inFlightRefreshRef.current = null;
      }
    })();

    inFlightRefreshRef.current = task;
    return task;
  }, [applyCart]);

  const clearCartState = useCallback(() => {
    setItemCount(0);
    setCart(null);
  }, []);

  const value = useMemo(
    () => ({ itemCount, cart, refreshCart, setCartFromResponse: applyCart, clearCartState }),
    [applyCart, cart, clearCartState, itemCount, refreshCart],
  );

  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (
        path.startsWith('/login') ||
        path.startsWith('/register') ||
        path.startsWith('/forgot-password') ||
        path.startsWith('/reset-password')
      ) {
        return;
      }
    }
    void refreshCart();
  }, [refreshCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCartState = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCartState must be used within CartProvider');
  }
  return context;
};
