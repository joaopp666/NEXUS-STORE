import { useState } from 'react';
import { Pencil, Plus, Trash2, MapPin, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { customerService } from '../../services/customerService';
import Field from '../../components/common/Field';
import AddressForm, { EMPTY_ADDRESS } from '../../components/common/AddressForm';
import { maskCpf, maskPhone, maskCep } from '../../utils/masks';
import { validateProfile, validateAddress } from '../../utils/validators';

function PersonalData({ user, onSaved }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState({ name: user.name, email: user.email, phone: maskPhone(user.phone) });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const start = () => { setValues({ name: user.name, email: user.email, phone: maskPhone(user.phone) }); setErrors({}); setEditing(true); };
  const change = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: name === 'phone' ? maskPhone(value) : value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };
  const save = async (e) => {
    e.preventDefault();
    const found = validateProfile(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    try {
      await customerService.updateProfile(user.id, values);
      onSaved();
      setEditing(false);
      toast.success('Informações atualizadas.');
    } catch (err) {
      setErrors(err.fields || {});
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Informações pessoais</h2>
        {!editing && <button type="button" className="btn btn-outline btn-sm" onClick={start}><Pencil size={14} />Editar informações</button>}
      </div>
      {editing ? (
        <form onSubmit={save} noValidate>
          <Field label="Nome completo" name="name" value={values.name} onChange={change} error={errors.name} />
          <Field label="E-mail" name="email" type="email" value={values.email} onChange={change} error={errors.email} />
          <Field label="Telefone" name="phone" type="tel" value={values.phone} onChange={change} error={errors.phone} />
          <Field label="CPF" value={maskCpf(user.cpf)} readOnly disabled hint="O CPF não pode ser alterado por aqui." />
          <div className="actions-row">
            <button type="submit" className="btn btn-blue" disabled={loading}>{loading ? <><Loader2 size={16} className="spin" />Salvando...</> : 'Salvar alterações'}</button>
            <button type="button" className="btn btn-outline" onClick={() => setEditing(false)} disabled={loading}>Cancelar</button>
          </div>
        </form>
      ) : (
        <dl className="info-list">
          <div><dt>Nome completo</dt><dd>{user.name}</dd></div>
          <div><dt>E-mail</dt><dd>{user.email}</dd></div>
          <div><dt>Telefone</dt><dd>{maskPhone(user.phone) || '—'}</dd></div>
          <div><dt>CPF</dt><dd>{maskCpf(user.cpf) || '—'}</dd></div>
        </dl>
      )}
    </section>
  );
}

function Addresses({ user, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(null); // null = fechado
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const open = (addr) => { setErrors({}); setForm(addr ? { ...EMPTY_ADDRESS, ...addr, zip: maskCep(addr.zip) } : { ...EMPTY_ADDRESS }); };
  const save = async (e) => {
    e.preventDefault();
    const found = validateAddress(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    try {
      await customerService.saveAddress(user.id, form);
      onSaved();
      setForm(null);
      toast.success('Endereço salvo.');
    } catch (err) { setErrors(err.fields || {}); toast.error(err.message); }
    finally { setLoading(false); }
  };
  const remove = async (a) => {
    await customerService.removeAddress(user.id, a.id);
    onSaved();
    toast.success('Endereço removido.');
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Endereços cadastrados</h2>
        {!form && <button type="button" className="btn btn-outline btn-sm" onClick={() => open(null)}><Plus size={14} />Novo endereço</button>}
      </div>
      {user.addresses.length === 0 && !form && <p className="muted">Nenhum endereço cadastrado.</p>}
      <ul className="addr-list">
        {user.addresses.map((a) => (
          <li key={a.id}>
            <MapPin size={18} />
            <div className="grow">
              <strong>{a.street}, {a.number}{a.complement ? ` — ${a.complement}` : ''}</strong>
              <span className="muted">{a.district} · {a.city}/{a.state} · CEP {maskCep(a.zip)}</span>
            </div>
            <button type="button" className="icon-btn" aria-label="Editar endereço" onClick={() => open(a)}><Pencil size={16} /></button>
            <button type="button" className="icon-btn" aria-label="Remover endereço" onClick={() => remove(a)}><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
      {form && (
        <form onSubmit={save} noValidate style={{ marginTop: '1rem' }}>
          <AddressForm values={form} errors={errors} onChange={setForm} />
          <div className="actions-row">
            <button type="submit" className="btn btn-blue" disabled={loading}>{loading ? <><Loader2 size={16} className="spin" />Salvando...</> : 'Salvar endereço'}</button>
            <button type="button" className="btn btn-outline" onClick={() => setForm(null)} disabled={loading}>Cancelar</button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  return (
    <div className="container page">
      <h1 className="page-title" style={{ fontSize: '2rem' }}>Meu perfil</h1>
      <div className="stack" style={{ maxWidth: 760 }}>
        <PersonalData user={user} onSaved={refreshUser} />
        <Addresses user={user} onSaved={refreshUser} />
      </div>
    </div>
  );
}
