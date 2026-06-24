export function Select({ value, onChange, onValueChange, disabled, children, className = '', ...props }) {
  const handleChange = (event) => {
    onValueChange?.(event.target.value);
    onChange?.(event);
  };

  return (
    <select
      value={value}
      onChange={handleChange}
      disabled={disabled}
      className={`rounded border border-gray-300 px-3 py-2 focus:border-purple-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function SelectItem({ value, children, ...props }) {
  return (
    <option value={value} {...props}>
      {children}
    </option>
  );
}

export function SelectTrigger({ children, className = '', ...props }) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

export function SelectContent({ children, className = '', ...props }) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

export function SelectValue({ value, options }) {
  const label = options?.find((opt) => opt.value === value)?.label || '';
  return <span>{label}</span>;
}
