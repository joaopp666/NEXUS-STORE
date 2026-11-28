import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/common/ProtectedRoute';
import HomePage from './pages/home/HomePage';
import CatalogPage from './pages/products/CatalogPage';
import ProductDetailPage from './pages/products/ProductDetailPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import CartPage from './pages/cart/CartPage';
import CheckoutPage from './pages/checkout/CheckoutPage';
import OrderConfirmationPage from './pages/checkout/OrderConfirmationPage';
import OrdersPage from './pages/orders/OrdersPage';
import OrderDetailPage from './pages/orders/OrderDetailPage';
import ProfilePage from './pages/profile/ProfilePage';
import AdminLayout from './components/admin/AdminLayout';
import DashboardPage from './pages/admin/DashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import ProductFormPage from './pages/admin/ProductFormPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminCustomerDetailPage from './pages/admin/AdminCustomerDetailPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="produtos" element={<CatalogPage />} />
        <Route path="produtos/:id" element={<ProductDetailPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="cadastro" element={<RegisterPage />} />
        <Route path="recuperar-senha" element={<ForgotPasswordPage />} />

        {/* Área do cliente — exige autenticação (RN02) com perfil "customer" */}
        <Route path="carrinho" element={<ProtectedRoute role="customer"><CartPage /></ProtectedRoute>} />
        <Route path="checkout" element={<ProtectedRoute role="customer"><CheckoutPage /></ProtectedRoute>} />
        <Route path="pedidos" element={<ProtectedRoute role="customer"><OrdersPage /></ProtectedRoute>} />
        <Route path="pedidos/:id" element={<ProtectedRoute role="customer"><OrderDetailPage /></ProtectedRoute>} />
        <Route path="pedidos/:id/confirmacao" element={<ProtectedRoute role="customer"><OrderConfirmationPage /></ProtectedRoute>} />
        <Route path="perfil" element={<ProtectedRoute role="customer"><ProfilePage /></ProtectedRoute>} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Painel administrativo: layout próprio. Proteção APENAS VISUAL; o backend deverá validar o perfil em cada requisição. */}
      <Route path="admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="produtos" element={<AdminProductsPage />} />
        <Route path="produtos/novo" element={<ProductFormPage />} />
        <Route path="produtos/:id/editar" element={<ProductFormPage />} />
        <Route path="pedidos" element={<AdminOrdersPage />} />
        <Route path="pedidos/:id" element={<AdminOrderDetailPage />} />
        <Route path="clientes" element={<AdminCustomersPage />} />
        <Route path="clientes/:id" element={<AdminCustomerDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
