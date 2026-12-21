import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, RoleGuard } from '@/app/router/RouteGuards';
import { useAuthStore } from '@/store/auth.store';

describe('Route & Role Guards', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it('redirects unauthenticated customer route to login', () => {
    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <Routes>
          <Route path="/login" element={<div>Login View</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/checkout" element={<div>Checkout View</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login View')).toBeInTheDocument();
  });

  it('blocks CUSTOMER role from admin routes and redirects to unauthorized', () => {
    useAuthStore.getState().setSession({
      user: {
        id: 'u1',
        fullName: 'Test Customer',
        email: 'c@example.com',
        role: 'CUSTOMER',
        isVerified: true,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
      accessToken: 'token',
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/unauthorized" element={<div>Unauthorized View</div>} />
          <Route element={<RoleGuard allowedRoles={['ADMIN', 'STAFF']} />}>
            <Route path="/admin" element={<div>Admin View</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Unauthorized View')).toBeInTheDocument();
  });

  it('allows ADMIN role to view admin routes', () => {
    useAuthStore.getState().setSession({
      user: {
        id: 'u2',
        fullName: 'Admin User',
        email: 'admin@aurelia.in',
        role: 'ADMIN',
        isVerified: true,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
      accessToken: 'token',
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<RoleGuard allowedRoles={['ADMIN', 'STAFF']} />}>
            <Route path="/admin" element={<div>Admin View</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin View')).toBeInTheDocument();
  });
});
