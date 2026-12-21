import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WishlistState {
  productIds: string[];
  toggleProduct: (productId: string) => boolean;
  removeProduct: (productId: string) => void;
  setProductIds: (ids: string[]) => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      productIds: ['prod-1', 'prod-4'],
      toggleProduct: (productId) => {
        const exists = get().productIds.includes(productId);
        set((state) => ({
          productIds: exists
            ? state.productIds.filter((id) => id !== productId)
            : [...state.productIds, productId],
        }));
        return !exists;
      },
      removeProduct: (productId) =>
        set((state) => ({
          productIds: state.productIds.filter((id) => id !== productId),
        })),
      setProductIds: (productIds) => set({ productIds }),
    }),
    {
      name: 'aurelia-wishlist',
    }
  )
);
