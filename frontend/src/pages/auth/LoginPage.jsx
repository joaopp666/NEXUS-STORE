import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import AuthShell from '../../components/layout/AuthShell';
import Field from '../../components/common/Field';
import { useAuth } from '../../context/AuthContext';
import { validateLogin } from '../../utils/validators';
import { DEMO_ACCOUNTS } from '../../data/seed';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [values, setValues] = useState({ email: state?.email || '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const found = validateLogin(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const user = await login(values.email, values.password);
      // Perfil define o destino: administrador → painel; cliente → página de origem ou início.
      navigate(user.role === 'admin' ? '/admin' : state?.from || '/', { replace: true });
    } catch (err) {
      setFormError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Entrar" subtitle="Acesse sua conta para comprar e acompanhar pedidos.">
      {state?.message && <div className="alert alert-info" role="status"><Info size={18} />{state.message}</div>}
      {state?.registered && <div className="alert alert-ok" role="status"><CheckCircle2 size={18} />Conta criada com sucesso. Entre para continuar.</div>}
      {formError && <div className="alert alert-error" role="alert"><AlertCircle size={18} />{formError}</div>}

      <form onSubmit={submit} noValidate>
        <Field label="E-mail" name="email" type="email" autoComplete="email" value={values.email} onChange={change} error={errors.email} />
        <Field label="Senha" name="password" type="password" autoComplete="current-password" value={values.password} onChange={change} error={errors.password} />
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? <><Loader2 size={18} className="spin" />Entrando...</> : 'Entrar'}
        </button>
      </form>

      <div className="auth-links">
        <Link to="/recuperar-senha">Esqueci minha senha</Link>
        <Link to="/cadastro" state={state?.from ? { from: state.from } : undefined}>Criar conta</Link>
      </div>

      <div className="demo-box">
        <strong>Contas de demonstração</strong><br />
        Administrador: <code>{DEMO_ACCOUNTS.admin.email}</code> / <code>{DEMO_ACCOUNTS.admin.password}</code><br />
        Cliente: <code>{DEMO_ACCOUNTS.customer.email}</code> / <code>{DEMO_ACCOUNTS.customer.password}</code>
      </div>
    </AuthShell>
  );
}
