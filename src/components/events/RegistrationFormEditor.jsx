import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { fieldTypes, isChoiceField } from '../../../shared/registrationForm.js';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

const control = 'w-full rounded-xl border border-brand-border bg-brand-bg px-3 py-2 text-sm text-brand-text focus:border-[#E64B24] focus:outline-none';

export function RegistrationField({ field, prefix = 'preview', value, error }) {
  const options = (field.options ?? []).map((option) => option.trim()).filter(Boolean);
  const inputId = `${prefix}-${field.id}`;
  const label = <>{field.label || 'Untitled question'}{field.required && ' *'}</>;

  if (field.type === 'radio') {
    return (
      <fieldset className="space-y-1">
        <legend className="font-semibold">{label}</legend>
        {!field.required && (
          <label className="flex items-center gap-2">
            <input type="radio" name={field.id} value="" defaultChecked={value == null} /> No answer
          </label>
        )}
        {options.map((option, index) => (
          <label key={index} className="flex items-center gap-2">
            <input type="radio" name={field.id} value={option} defaultChecked={value === option} required={field.required} /> {option}
          </label>
        ))}
        {!options.length && <p className="text-slate-500">Add choices to preview this question.</p>}
        {error && <p className="text-rose-700">{error}</p>}
      </fieldset>
    );
  }

  const props = {
    id: inputId, name: field.id, className: control, required: field.required,
    defaultValue: value ?? '', 'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${inputId}-error` : undefined,
  };
  if (field.type === 'checkbox') {
    return (
      <div>
        <label className="flex items-center gap-2">
          <input type="checkbox" name={field.id} defaultChecked={value === true} required={field.required} /> {label}
        </label>
        {error && <p className="text-rose-700">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <label className="block font-semibold" htmlFor={inputId}>{label}</label>
      {field.type === 'select' ? (
        <select {...props}>
          <option value="" disabled={field.required}>Choose an option</option>
          {options.map((option, index) => <option key={index}>{option}</option>)}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea {...props} rows={3} placeholder={field.placeholder} />
      ) : (
        <input {...props} type={field.type} step={field.type === 'number' ? 'any' : undefined}
          autoComplete={field.id === 'fullName' ? 'name' : field.id === 'email' ? 'email' : undefined}
          placeholder={field.placeholder} disabled={field.type === 'file'} />
      )}
      {error && <p id={`${inputId}-error`} className="text-rose-700">{error}</p>}
    </div>
  );
}

export function RegistrationFormEditor({
  fields = [], setFields, details, setDetails, eventTitle, published, closed, saving, error, onSave,
  protectedFields = [], availability,
}) {
  const locked = saving || closed;
  const safeDetails = details ?? { title: '', description: '', instructions: '' };
  const hasLegacyFile = fields.some(({ type }) => type === 'file');
  const protectedQuestions = new Map(protectedFields.map((field) => [field.id, field]));

  const updateField = (id, updates) => {
    setFields((current) => current.map((field) => field.id === id ? { ...field, ...updates } : field));
  };

  const moveField = (index, direction) => {
    setFields((current) => {
      const next = [...current];
      const target = index + direction;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const addField = () => {
    setFields((current) => [...current, {
      id: `field_${crypto.randomUUID()}`,
      label: '',
      type: 'text',
      required: false,
      fixed: false,
    }]);
  };

  return (
    <section className="space-y-6 rounded-3xl border border-brand-border bg-brand-surface p-5 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-brand-border pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-bold text-brand-text">Registration Form</h3>
            <Badge variant={published ? 'success' : 'navy'}>{published ? 'Form Published' : 'Form Draft'}</Badge>
          </div>
          <p className="max-w-xl text-sm text-brand-muted">
            {closed
              ? 'The form is read-only for completed and cancelled events.'
              : 'Save Draft stores the current configuration and unpublishes it. Publish Form saves and marks it published independently of event status.'}
          </p>
          {availability && <p className="text-sm font-medium text-brand-muted">{availability}</p>}
        </div>
        {!closed && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" disabled={locked} onClick={() => onSave(false)}>Save Draft</Button>
            <Button size="sm" disabled={locked || hasLegacyFile} onClick={() => onSave(true)}>Publish Form</Button>
          </div>
        )}
      </div>
      {saving && <p role="status" className="text-sm text-brand-muted">Saving changes…</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {hasLegacyFile && <p className="text-sm text-brand-muted">Change or remove legacy file fields before publishing.</p>}
      {!!protectedFields.length && <p className="text-sm text-brand-muted">Existing questions keep their type and choices once responses exist. New questions must be optional.</p>}

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-3">
          <fieldset disabled={locked} className="space-y-3 rounded-2xl border border-brand-border p-4">
            {Object.entries({ title: 'Form title', description: 'Form description', instructions: 'Participant instructions' }).map(([key, label]) => (
              <label key={key} className="block space-y-1 text-sm">
                <span>{label}</span>
                {key === 'title' ? (
                  <input className={control} value={safeDetails[key] ?? ''} maxLength={120} placeholder={eventTitle}
                    onChange={(e) => setDetails({ ...safeDetails, [key]: e.target.value })} />
                ) : (
                  <textarea className={control} rows={3} value={safeDetails[key] ?? ''} maxLength={2000}
                    onChange={(e) => setDetails({ ...safeDetails, [key]: e.target.value })} />
                )}
              </label>
            ))}
          </fieldset>
          <h4 className="font-bold text-brand-text">Form Fields</h4>
          {fields.map((field, index) => {
            const previous = protectedQuestions.get(field.id);
            const options = field.options ?? [];
            return (
            <div key={field.id} className="space-y-3 rounded-2xl border border-brand-border bg-brand-bg p-4">
              {field.fixed ? (
                <div className="text-sm">
                  <span className="font-bold text-brand-text">{field.label}</span>
                  <span className="ml-2 text-brand-muted">Required</span>
                </div>
              ) : (
                <fieldset disabled={locked} className="space-y-3">
                  <label className="block space-y-1 text-sm">
                    <span>Field label</span>
                    <input className={control} value={field.label} maxLength={120}
                      onChange={(e) => updateField(field.id, { label: e.target.value })} />
                  </label>
                  <label className="block space-y-1 text-sm">
                    <span>Field type</span>
                    <select className={control} value={field.type} disabled={Boolean(previous)} onChange={(e) => {
                      const type = e.target.value;
                      updateField(field.id, { type, options: isChoiceField(type) ? field.options ?? [] : [] });
                    }}>
                      {Object.entries(fieldTypes).filter(([type]) => type !== 'file' || field.type === 'file')
                        .map(([type, label]) => <option key={type} value={type}>{label}</option>)}
                    </select>
                  </label>
                  {isChoiceField(field.type) && (
                    <div className="space-y-2 text-sm">
                      <p className="font-medium">Choices</p>
                      {options.map((option, optionIndex) => {
                        const protectedOption = previous?.options?.includes(option);
                        return (
                          <div key={optionIndex} className="flex items-center gap-2">
                            <input className={control} aria-label={`Choice ${optionIndex + 1}`} value={option}
                              disabled={protectedOption} maxLength={120}
                              onChange={(e) => updateField(field.id, {
                                options: options.map((value, position) => position === optionIndex ? e.target.value : value),
                              })} />
                            <Button size="sm" variant="ghost" icon={Trash2} disabled={locked || protectedOption}
                              onClick={() => updateField(field.id, {
                                options: options.filter((_, position) => position !== optionIndex),
                              })}>Remove choice</Button>
                          </div>
                        );
                      })}
                      <Button size="sm" variant="secondary" disabled={locked || options.length >= 30}
                        onClick={() => updateField(field.id, { options: [...options, ''] })}>Add choice</Button>
                    </div>
                  )}
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={field.required} disabled={protectedFields.length > 0 && !previous?.required}
                      onChange={(e) => updateField(field.id, { required: e.target.checked })} /> Required
                  </label>
                </fieldset>
              )}
              {!field.fixed && !closed && (
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" icon={ArrowUp}
                    disabled={locked || index === 0 || fields[index - 1].fixed} onClick={() => moveField(index, -1)}>Move up</Button>
                  <Button variant="secondary" size="sm" icon={ArrowDown}
                    disabled={locked || index === fields.length - 1 || fields[index + 1].fixed} onClick={() => moveField(index, 1)}>Move down</Button>
                  <Button variant="secondary" size="sm" icon={Copy} disabled={locked || fields.length >= 40}
                    onClick={() => setFields((current) => [
                      ...current.slice(0, index + 1),
                      { ...field, id: `field_${crypto.randomUUID()}`, label: (field.label + ' (copy)').slice(0, 120), required: false },
                      ...current.slice(index + 1),
                    ])}>Duplicate</Button>
                  <Button variant="ghost" size="sm" icon={Trash2} disabled={locked || Boolean(previous)}
                    onClick={() => setFields((current) => current.filter(({ id }) => id !== field.id))}>Remove</Button>
                </div>
              )}
            </div>
            );
          })}
          {!closed && <Button variant="secondary" size="sm" icon={Plus} disabled={locked || fields.length >= 40} onClick={addField}>Add Custom Field</Button>}
        </div>

        <form id="registration-preview" onSubmit={(event) => event.preventDefault()} className="space-y-4 rounded-2xl border border-brand-border p-5 text-sm text-brand-text">
          <h4 className="font-bold">Participant Preview</h4>
          <p className="text-brand-muted">Try the fields here. Preview answers are discarded.</p>
          <h5 className="text-xl font-semibold">{safeDetails.title || eventTitle}</h5>
          <p className="whitespace-pre-wrap">{safeDetails.description}</p>
          <p className="whitespace-pre-wrap">{safeDetails.instructions}</p>
          {fields.map((field) => <RegistrationField key={`${field.id}-${field.type}`} field={field} />)}
        </form>
      </div>
    </section>
  );
}
