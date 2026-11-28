# NEXUS STORE — Frontend

Loja virtual de eletrônicos desenvolvida em **React**. Este repositório contém **somente o frontend**: não há backend, API nem banco de dados.
Todos os dados são **fictícios** e ficam no `localStorage` do navegador.

## Objetivo

Entregar uma aplicação web completa, navegável e funcional (loja + área do cliente + painel administrativo) para validar fluxos e regras
de negócio do BRD/ERS da NEXUS STORE, já organizada para, depois, trocar os dados fictícios por uma API REST em **Python/FastAPI + PostgreSQL**.

## Tecnologias

React 18 · JavaScript · HTML5 · CSS3 · React Router DOM 6 · Context API · localStorage · Recharts · lucide-react (ícones) · Vite · Vitest + React Testing Library.

## Como executar

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm run build      # build de produção (pasta dist/)
```

## Credenciais fictícias

| Perfil | E-mail | Senha |
|---|---|---|
| **Administrador** | `admin@nexusstore.com` | `Admin@123` |
| Cliente (com pedidos de exemplo) | `cliente@teste.com` | `Cliente@123` |

Há ainda 2 clientes de exemplo (`carlos.ramos@exemplo.com` / `Carlos@123` e `bia.nogueira@exemplo.com` / `Beatriz@123`).
Qualquer pessoa pode criar uma conta de cliente em **/cadastro**. Contas de administrador não podem ser criadas pelo cadastro.

Cupons de teste: `NEXUS10` (10%), `BEMVINDO50` (R$ 50 a partir de R$ 300) e `TECH15` (15% a partir de R$ 1.000).
Cartão de teste (apenas validado na tela): `4111 1111 1111 1111`, validade futura, qualquer CVV.

## Funcionalidades (11 telas)

| # | Tela | Rota |
|---|---|---|
| 1 | Login (+ recuperação de senha simulada) | `/login`, `/recuperar-senha` |
| 2 | Cadastro | `/cadastro` |
| 3 | Página inicial | `/` |
| 4 | Catálogo (busca, categoria, preço, ordenação) | `/produtos` |
| 5 | Detalhes do produto | `/produtos/:id` |
| 6 | Carrinho (cupons) | `/carrinho` |
| 7 | Checkout | `/checkout` |
| 8 | Confirmação do pedido | `/pedidos/:id/confirmacao` |
| 9 | Meus pedidos (+ detalhes) | `/pedidos`, `/pedidos/:id` |
| 10 | Perfil e endereços | `/perfil` |
| 11 | Painel administrativo | `/admin` (dashboard, produtos, pedidos, clientes) |

Regras de negócio RN01–RN14 estão implementadas e cobertas por testes (estoque, carrinho, cálculo, pedidos, histórico, integridade, cancelamento, pagamento simulado).
Pontos de atenção:

- **Estoque:** revalidado no checkout; baixa na confirmação do pedido; nunca fica negativo; cancelar um pedido (até "Em preparação") devolve o estoque uma única vez.
- **Pedidos:** guardam um *snapshot* dos produtos (nome, preço, quantidade). Excluir ou alterar um produto não altera pedidos antigos.
- **Status:** Aguardando pagamento → Pagamento aprovado → Em preparação → Enviado → Entregue. "Cancelado" é um status adicional (RN12). Transições fora do fluxo são recusadas.
- **Faturamento do dashboard:** pedidos com pagamento aprovado em diante (exclui "Aguardando pagamento" e "Cancelado").
- **Administrador não compra** e **não altera senha de clientes**.

## Persistência com localStorage

- Os dados iniciais (17 produtos, usuários, cupons e 12 pedidos de exemplo) são gravados **uma única vez** (`services/bootstrap.js`) e controlados por uma chave de versão.
  Atualizar a página **não** recria os dados nem apaga suas alterações; versões novas apenas **acrescentam** o que falta.
- Para voltar ao estado inicial, apague as chaves `nexus:*` em *DevTools → Application → Local Storage*.
- Somente `services/storage.js` acessa o `localStorage`. Componentes e páginas nunca o usam diretamente.
- Senhas ficam como hash de demonstração (FNV-1a), apenas para não ficarem em texto puro. **Não é seguro.** Dados de cartão **nunca** são gravados.

## Pagamentos simulados

Cartão, PIX e boleto são **apenas simulação**: não há integração com gateways, bancos ou instituições financeiras (RN13).
Cartão é "aprovado" na hora; PIX e boleto geram pedido "Aguardando pagamento" e nenhum código/boleto real é emitido.

## Sem backend nem banco de dados

Esta etapa **não** inclui API, FastAPI, PostgreSQL ou Docker. Login, permissões, estoque e pedidos são simulados no navegador.

> ⚠️ **Segurança:** o controle de acesso por perfil (rotas protegidas, bloqueio do `/admin`) é **apenas visual**. Quem abrir o DevTools pode alterar o
> `localStorage`. A autorização real (tokens, perfis, permissões, validação de estoque/preço, transações) **precisa ser implementada e validada pelo backend**.

## Como conectar à API FastAPI (futuro)

Arquitetura em camadas: **Páginas/Componentes → Contextos/Hooks → Serviços → (localStorage hoje / HTTP amanhã)**.

1. Cada arquivo em `src/services/` expõe métodos assíncronos e traz comentado o endpoint futuro:

   | Serviço | Endpoints previstos |
   |---|---|
   | `authService` | `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `GET /auth/me` |
   | `productService` | `GET /products`, `GET /products/{id}`, `POST /products`, `PUT/PATCH /products/{id}`, `DELETE /products/{id}` |
   | `cartService` | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/{id}`, `DELETE /cart/items/{id}`, `PUT/DELETE /cart/coupon` |
   | `orderService` | `POST /orders`, `GET /orders`, `GET /orders/{id}`, `PATCH /orders/{id}/status` |
   | `customerService` | `GET /customers`, `GET /customers/{id}`, `PATCH /customers/me`, `/customers/me/addresses` |

2. Para integrar, substitua o **corpo** de cada método por `fetch` (crie, por exemplo, `services/http.js` com a URL base e o token no cabeçalho).
   Como os métodos já são `async` e lançam `ServiceError` com `message` e `fields` (erros por campo), **páginas e contextos não precisam mudar**.
3. Remova `services/bootstrap.js`, `services/storage.js` e `data/seed.js` quando o banco existir (o *seed* vira *migration/fixture* no backend).
4. No backend, **repita** todas as validações feitas aqui (permissão por perfil, estoque, preços, cupons, transições de status) e use transações para criar pedidos.
5. Guarde o token de forma segura (preferencialmente cookie `HttpOnly`) e proteja as rotas também no servidor.

## Estrutura de pastas

```
frontend/
├── index.html, vite.config.js, package.json, README.md
├── public/                     favicon
├── scripts/                    executor Node dos testes de lógica (npm run test:logic)
└── src/
    ├── main.jsx, App.jsx       provedores e rotas
    ├── assets/
    ├── components/
    │   ├── common/             Field, Spinner, QuantitySelector, AddressForm, ConfirmDialog, ProtectedRoute
    │   ├── layout/             Header, Footer, Layout, AuthShell
    │   ├── products/           ProductCard, ProductGrid, ProductImage
    │   ├── cart/
    │   ├── orders/             OrderDetails, StatusBadge
    │   └── admin/              AdminLayout, useAdminOrders
    ├── pages/
    │   ├── auth/  home/  products/  cart/  checkout/  orders/  profile/
    │   └── admin/              Dashboard, Produtos, Pedidos, Clientes
    ├── context/                Auth, Products, Cart, Toast
    ├── hooks/                  useProductFilters, useAddToCart
    ├── services/               auth, products, cart, orders, customers (+ storage, bootstrap)
    ├── data/                   seed.js (dados fictícios), states.js
    ├── utils/                  validators, masks, format, pricing, stats, orderStatus, productFilters
    ├── styles/                 tokens.css, global.css, commerce.css, admin.css
    └── __tests__/              testes de lógica (*.test.js) e de interface (ui/*.test.jsx)
```

## Testes

```bash
npm test             # Vitest: todos os testes (lógica + interface), roda uma vez
npm run test:watch   # modo observação
npm run test:logic   # opcional: só os testes de lógica, usando apenas Node (sem npm install)
```

- **Testes de lógica** (`src/__tests__/*.test.js`, 108 casos): cadastro, e-mail duplicado, login (cliente/admin), logout, pesquisa, filtros e ordenação,
  carrinho, cálculo, cupons, estoque, finalização, pedidos, histórico, permissões, perfil, CRUD de produtos, integridade histórica, status/cancelamento, indicadores.
- **Testes de interface** (`src/__tests__/ui/*.test.jsx`, 86 casos, React Testing Library): os mesmos fluxos pela tela, incluindo bloqueio de `/admin` para clientes.
- Os dados dos testes são resetados a cada caso; a latência simulada é zerada em ambiente de teste.

## Limitações conhecidas

- Imagens: sem arquivos de imagem; os produtos usam um ícone da categoria. O admin pode informar uma **URL** de imagem (não há upload).
- CEP: sem consulta automática de endereço (não há API externa); o preenchimento é manual.
- Recuperação de senha: simulada (nenhum e-mail é enviado).
- Sem tempo real: o estoque é conferido ao carregar/finalizar, não é atualizado ao vivo entre abas.
- Todo o controle de segurança é simulado no navegador (ver aviso acima).
