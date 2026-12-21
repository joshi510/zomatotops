import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types/entities';

interface CartState {
  items: CartItem[];
  couponCode: string | null;
  addItem: (item: CartItem) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  applyCouponCode: (code: string | null) => void;
  setItems: (items: CartItem[]) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: null,
      addItem: (incoming) =>
        set((state) => {
          const existing = state.items.find((item) => item.variantId === incoming.variantId);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.variantId === incoming.variantId
                  ? {
                      ...item,
                      quantity: Math.min(item.maxStock, item.quantity + incoming.quantity),
                    }
                  : item
              ),
            };
          }
          return { items: [...state.items, incoming] };
        }),
      updateQuantity: (itemId, quantity) =>
        set((state) => ({
          items: state.items
            .map((item) =>
              item.id === itemId
                ? { ...item, quantity: Math.max(1, Math.min(item.maxStock, quantity)) }
                : item
            )
            .filter((item) => item.quantity > 0),
        })),
      removeItem: (itemId) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== itemId),
        })),
      applyCouponCode: (code) => set({ couponCode: code }),
      setItems: (items) => set({ items }),
      clearCart: () => set({ items: [], couponCode: null }),
    }),
    {
      name: 'aurelia-cart',
    }
  )
);
