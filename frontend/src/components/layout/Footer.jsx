import { Link } from 'react-router-dom';
import { Logo } from './Header';
import { CATEGORIES } from '../../data/seed';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p style={{ marginTop: '.8rem', maxWidth: '32ch', fontSize: '.9rem' }}>
              Eletrônicos selecionados para quem trabalha, joga e cria. Projeto de demonstração: nenhuma compra é real.
            </p>
          </div>
          <div>
            <h4>Categorias</h4>
            <ul>{CATEGORIES.map((c) => <li key={c.id}><Link to={`/produtos?categoria=${c.id}`}>{c.label}</Link></li>)}</ul>
          </div>
          <div>
            <h4>Minha conta</h4>
            <ul>
              <li><Link to="/login">Entrar</Link></li>
              <li><Link to="/cadastro">Criar conta</Link></li>
              <li><Link to="/pedidos">Meus pedidos</Link></li>
              <li><Link to="/carrinho">Carrinho</Link></li>
            </ul>
          </div>
          <div>
            <h4>Sobre a loja</h4>
            <ul>
              <li>Uberlândia, MG</li>
              <li>contato@nexusstore.demo</li>
              <li>Seg a sex, 9h às 18h</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} NEXUS STORE. Todos os direitos reservados.</span>
          <span>Dados fictícios · sem backend</span>
        </div>
      </div>
    </footer>
  );
}
