import { beforeEach, describe, expect, it } from 'vitest';
import { useWishlistStore } from '@/store/wishlist.store';

describe('Wishlist Store', () => {
  beforeEach(() => {
    useWishlistStore.getState().setProductIds([]);
  });

  it('toggles products in and out of wishlist', () => {
    const added = useWishlistStore.getState().toggleProduct('prod-2');
    expect(added).toBe(true);
    expect(useWishlistStore.getState().productIds).toContain('prod-2');

    const stillPresent = useWishlistStore.getState().toggleProduct('prod-2');
    expect(stillPresent).toBe(false);
    expect(useWishlistStore.getState().productIds).not.toContain('prod-2');
  });
});
