'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { SizeCode } from '@/lib/types';

export interface CartItem {
  key: string; // `${productId}__${colorName}__${size}`
  productId: string;
  slug: string;
  title: string;
  colorName: string;
  colorHex: string;
  size: SizeCode;
  sku: string;
  price: number;
  maxStock: number;
  quantity: number;
  thumbnail: string;
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, 'key'>, openDrawer?: boolean) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'kala_studio_bag_v1';

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const addItem = (incoming: Omit<CartItem, 'key'>, openDrawer = true) => {
    const colorKey = (incoming.colorName || '').trim().toLowerCase();
    const key = `${incoming.productId}__${colorKey}__${incoming.size}`;
    setItems((prev) => {
      const existing = prev.find((x) => x.key === key);
      if (existing) {
        const nextQty = Math.min(incoming.maxStock, existing.quantity + incoming.quantity);
        return prev.map((x) =>
          x.key === key ? { ...x, quantity: nextQty, maxStock: incoming.maxStock } : x
        );
      }
      return [...prev, { ...incoming, key }];
    });
    if (openDrawer) setIsCartOpen(true);
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((x) => x.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((x) =>
        x.key === key ? { ...x, quantity: Math.min(x.maxStock, quantity) } : x
      )
    );
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((x) => x.key !== key));
  };

  const clearCart = () => setItems([]);

  const itemCount = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [items]
  );

  const value: CartContextValue = {
    items,
    itemCount,
    subtotal,
    isCartOpen,
    openCart: () => setIsCartOpen(true),
    closeCart: () => setIsCartOpen(false),
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
