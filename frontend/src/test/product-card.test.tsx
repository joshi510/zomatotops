import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from '@/components/common/ProductCard';
import { MOCK_PRODUCTS } from '@/services/mock-db';
import { useCartStore } from '@/store/cart.store';
import { useWishlistStore } from '@/store/wishlist.store';

describe('ProductCard Component', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
    useWishlistStore.getState().setProductIds([]);
  });

  it('renders product details and adds item to cart & wishlist', async () => {
    const user = userEvent.setup();
    const product = MOCK_PRODUCTS[0];

    render(
      <MemoryRouter>
        <ProductCard product={product} />
      </MemoryRouter>
    );

    expect(screen.getByText(product.name)).toBeInTheDocument();
    expect(screen.getByText(/₹8,900/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /quick add/i }));
    expect(useCartStore.getState().items).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /add .* to wishlist/i }));
    expect(useWishlistStore.getState().productIds).toContain(product.id);
  });
});
