
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Circle, Loader2 } from 'lucide-react';
import AuthShell from '../../components/layout/AuthShell';
import Field from '../../components/common/Field';
import { useAuth } from '../../context/AuthContext';
import { validateRegister, PASSWORD_RULES } from '../../utils/validators';

const EMPTY = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => {
    const { name, value } = e.target;

    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');

    const found = validateRegister(values);
    setErrors(found);

    if (Object.keys(found).length) return;

    setLoading(true);

    try {
      const user = await register(values);

      navigate('/login', {
        replace: true,
        state: {
          registered: true,
          email: user.email,
          from: state?.from,
        },
      });
    } catch (err) {
      setErrors(err.fields || {});
      setFormError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Leva menos de um minuto."
      asideTitle="Sua conta, seus pedidos."
      asideText="Com a conta você guarda o carrinho, acompanha cada pedido e edita seus dados quando quiser."
    >
      {formError && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          {formError}
        </div>
      )}

      <form onSubmit={submit} noValidate>
        <Field
          label="Nome completo"
          name="name"
          autoComplete="name"
          value={values.name}
          onChange={change}
          error={errors.name}
        />

        <Field
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={change}
          error={errors.email}
        />

        <Field
          label="Senha"
          name="password"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={change}
          error={errors.password}
        />

        <ul className="checklist" aria-label="Critérios da senha">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(values.password);

            return (
              <li key={r.id} className={ok ? 'ok' : ''}>
                {ok ? <Check size={14} /> : <Circle size={14} />}
                {r.label}
              </li>
            );
          })}
        </ul>

        <Field
          label="Confirmar senha"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={change}
          error={errors.confirmPassword}
        />

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="spin" />
              Cadastrando...
            </>
          ) : (
            'Cadastrar'
          )}
        </button>
      </form>

      <div className="auth-links">
        <span className="muted">Já tem conta?</span>
        <Link to="/login" state={state}>Entrar</Link>
      </div>
    </AuthShell>
  );
}
