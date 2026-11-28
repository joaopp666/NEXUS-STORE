import Field from './Field';
import { UFS } from '../../data/states';
import { maskCep } from '../../utils/masks';

// Formulário de endereço controlado (usado no checkout e no perfil).
export default function AddressForm({ values, errors = {}, onChange }) {
  const set = (name) => (e) => onChange({ ...values, [name]: name === 'zip' ? maskCep(e.target.value) : e.target.value });
  return (
    <div>
      <div className="form-row">
        <Field label="CEP" inputMode="numeric" placeholder="00000-000" autoComplete="postal-code" value={values.zip} onChange={set('zip')} error={errors.zip} />
        <Field label="Número" value={values.number} onChange={set('number')} error={errors.number} />
      </div>
      <Field label="Rua" autoComplete="address-line1" value={values.street} onChange={set('street')} error={errors.street} />
      <div className="form-row">
        <Field label="Complemento (opcional)" value={values.complement} onChange={set('complement')} />
        <Field label="Bairro" value={values.district} onChange={set('district')} error={errors.district} />
      </div>
      <div className="form-row">
        <Field label="Cidade" autoComplete="address-level2" value={values.city} onChange={set('city')} error={errors.city} />
        <div className="field">
          <label htmlFor="addr-state">Estado</label>
          <select id="addr-state" className="input" value={values.state} onChange={set('state')} aria-invalid={errors.state ? 'true' : 'false'}>
            <option value="">Selecione</option>
            {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
          </select>
          {errors.state && <span className="field-error" role="alert">{errors.state}</span>}
        </div>
      </div>
    </div>
  );
}

export const EMPTY_ADDRESS = { zip: '', street: '', number: '', complement: '', district: '', city: '', state: '' };
