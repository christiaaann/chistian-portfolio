import { useState } from 'react';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DynamicForm = ({ form, darkMode, onSubmit }) => {
  const [values, setValues] = useState({});
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const setValue = (id, value) =>
    setValues((prev) => ({ ...prev, [id]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitted) return;

    const answers = form.fields.map((field) => ({
      ...field,
      value: String(values[field.id] ?? '').trim(),
    }));

    const missing = answers.filter((f) => f.required && !f.value);
    if (missing.length) {
      setError(`Please fill in: ${missing.map((f) => f.label).join(', ')}`);
      return;
    }

    const emailField = answers.find((f) => f.type === 'email' && f.value);
    if (emailField && !EMAIL_PATTERN.test(emailField.value)) {
      setError('Invalid email format.');
      return;
    }

    setError('');
    setSubmitted(true);

    const text = [
      'Inquiry details:',
      ...answers.map((f) => `${f.label}: ${f.value || 'Not specified'}`),
    ].join('\n');

    onSubmit(text);
  };

  const inputClass = `w-full rounded-lg border px-3 py-2 text-[13px] outline-none transition-colors disabled:opacity-60 ${
    darkMode
      ? 'bg-zinc-950/60 border-white/10 text-zinc-100 placeholder:text-zinc-500 focus:border-white/25'
      : 'bg-white border-zinc-200 text-zinc-800 placeholder:text-zinc-400 focus:border-zinc-400'
  }`;

  const labelClass = `mb-1 block text-[11px] font-medium ${
    darkMode ? 'text-zinc-400' : 'text-zinc-500'
  }`;

  const renderField = (field) => {
    const common = {
      className: field.type === 'textarea' ? `${inputClass} resize-none` : inputClass,
      value: values[field.id] ?? '',
      placeholder: field.placeholder || undefined,
      onChange: (e) => setValue(field.id, e.target.value),
    };

    if (field.type === 'textarea') {
      return <textarea rows={3} {...common} />;
    }

    if (field.type === 'select') {
      return (
        <select {...common}>
          <option value="">Select an option</option>
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }

    return <input type={field.type === 'email' ? 'email' : 'text'} {...common} />;
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`rounded-2xl border p-3.5 ${
        darkMode ? 'bg-zinc-900 border-white/10' : 'bg-white border-zinc-200'
      }`}
    >
      <fieldset disabled={submitted} className="space-y-3">
        <p className={`text-xs font-semibold ${darkMode ? 'text-zinc-100' : 'text-zinc-800'}`}>
          {form.title}
        </p>

        {form.fields.map((field) => (
          <div key={field.id}>
            <label className={labelClass}>
              {field.label}
              {field.required && ' *'}
            </label>
            {renderField(field)}
          </div>
        ))}

        {error && <p className="text-[11px] text-red-500">{error}</p>}

        <button
          type="submit"
          className={`w-full cursor-pointer rounded-xl py-2 text-xs font-medium transition-colors disabled:cursor-default disabled:opacity-60 ${
            darkMode
              ? 'bg-white text-zinc-900 hover:bg-zinc-200'
              : 'bg-zinc-900 text-white hover:bg-zinc-800'
          }`}
        >
          {submitted ? 'Sent' : 'Send details'}
        </button>
      </fieldset>
    </form>
  );
};

export default DynamicForm;