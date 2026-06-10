import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cartApi } from '@services/commerce/commerce.api';
import type { Cart } from '@services/commerce/commerce.types';

interface CartContextValue {
  itemCount: number;
  cart: Cart | null;
  refreshCart: () => Promise<void>;
  setCartFromResponse: (cart: Cart) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [itemCount, setItemCount] = useState(0);
  const [cart, setCart] = useState<Cart | null>(null);

  const applyCart = useCallback((data: Cart) => {
    const count = (data.items ?? []).reduce(
      (total, item) => total + Number(item.quantity ?? 0),
      0,
    );
    setItemCount(count);
    setCart(data);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await cartApi.getCurrent();
      applyCart(data);
    } catch {
      setItemCount(0);
      setCart(null);
    }
  }, [applyCart]);

  const value = useMemo(
    () => ({ itemCount, cart, refreshCart, setCartFromResponse: applyCart }),
    [applyCart, cart, itemCount, refreshCart],
  );

  useEffect(() => {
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
