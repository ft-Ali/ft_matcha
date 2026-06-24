export default function Slider({ min = 0, max = 100, value, onChange, onValueChange, className = '', ...props }) {
  const currentValue = Array.isArray(value) ? value[0] : value;

  const handleChange = (event) => {
    const next = Number(event.target.value);
    onValueChange?.([next]);
    onChange?.(event);
  };

  return (
    <input
      type="range"
      min={min}
      max={max}
      value={currentValue}
      onChange={handleChange}
      className={`w-full accent-purple-600 ${className}`}
      {...props}
    />
  );
}
