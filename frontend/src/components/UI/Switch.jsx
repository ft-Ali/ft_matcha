export default function Switch({ checked, onChange, onCheckedChange, className = '', ...props }) {
  const handleChange = (event) => {
    onCheckedChange?.(event.target.checked);
    onChange?.(event);
  };

  return (
    <label className={`inline-flex cursor-pointer items-center ${className}`}>
      <input type="checkbox" checked={checked} onChange={handleChange} className="peer sr-only" {...props} />
      <div className="relative h-6 w-11 rounded-full bg-gray-200 transition peer-checked:bg-purple-600">
        <div className="absolute left-1 top-1 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-5" />
      </div>
    </label>
  );
}
