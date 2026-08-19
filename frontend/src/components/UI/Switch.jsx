export default function Switch({ checked = false, onChange, onCheckedChange, className = '', ...props }) {
  const handleChange = (event) => {
    onCheckedChange?.(event.target.checked);
    onChange?.(event);
  };

  return (
    <label className={`inline-flex cursor-pointer items-center ${className}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={handleChange}
        className="sr-only"
        {...props}
      />
      <div
        className={`relative h-6 w-11 rounded-full transition-colors ${
          checked ? 'bg-purple-600' : 'bg-gray-200'
        }`}
      >
        <div
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
          style={{ left: '0.25rem' }}
        />
      </div>
    </label>
  );
}
