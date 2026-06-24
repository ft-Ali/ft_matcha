export default function Input({ className = '', ...props }) {
  return (
    <input
      className={`rounded border border-gray-300 px-3 py-2 focus:border-purple-500 focus:outline-none ${className}`}
      {...props}
    />
  );
}
