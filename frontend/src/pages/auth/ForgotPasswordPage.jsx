import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import AuthShell from '../../components/layout/AuthShell';
import Field from '../../components/common/Field';
import { authService } from '../../services/authService';
import { isValidEmail } from '../../utils/validators';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) { setError('Informe um e-mail válido.'); return; }
    setError('');
    setLoading(true);
    await authService.requestPasswordReset(email);
    setLoading(false);
    setSent(true);
  };

  return (
    <AuthShell title="Recuperar senha" subtitle="Informe o e-mail da sua conta.">
      {sent ? (
        <div className="alert alert-ok" role="status">
          <CheckCircle2 size={18} />
          <span>Se existir uma conta com <strong>{email}</strong>, as instruções seriam enviadas por e-mail. Nesta versão de demonstração nenhum e-mail é enviado de fato.</span>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field label="E-mail" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} error={error} />
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? <><Loader2 size={18} className="spin" />Enviando...</> : 'Enviar instruções'}
          </button>
        </form>
      )}
      <div className="auth-links"><Link to="/login">Voltar ao login</Link></div>
    </AuthShell>
  );
}
