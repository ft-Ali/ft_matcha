export default function Label({ children, htmlFor = '', className = '', ...props }) {
  return (
    <label htmlFor={htmlFor} className={`mb-1 block font-medium text-gray-700 ${className}`} {...props}>
      {children}
    </label>
  );
}
