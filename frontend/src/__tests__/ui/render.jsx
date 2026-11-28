import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../../App';
import { ToastProvider } from '../../context/ToastContext';
import { AuthProvider } from '../../context/AuthContext';
import { ProductsProvider } from '../../context/ProductsContext';
import { CartProvider } from '../../context/CartContext';
import { resetData, loginCustomer, loginAdmin, newCustomer } from '../helpers';

// Monta a aplicação inteira (mesmos provedores do main.jsx) sem mexer nos dados.
// Útil para simular "atualizar a página".
export function mountApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <ProductsProvider>
            <CartProvider>
              <App />
            </CartProvider>
          </ProductsProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

// Prepara os dados fictícios e monta a aplicação em uma rota inicial.
//  as: 'customer' | 'admin' | 'new' (cliente sem pedidos) | undefined (visitante)
//  setup: função executada depois do login e antes da renderização (ex.: pré-carregar o carrinho)
export async function renderApp(path = '/', { as, setup } = {}) {
  resetData();
  let user = null;
  if (as === 'customer') user = await loginCustomer();
  if (as === 'admin') user = await loginAdmin();
  if (as === 'new') user = await newCustomer();
  if (setup) await setup(user);
  const ui = userEvent.setup();
  const view = mountApp(path);
  return { user, ui, ...view };
}
