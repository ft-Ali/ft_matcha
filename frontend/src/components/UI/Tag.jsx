export default function Tag({ isActive, isDisabled, className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm ${
        isActive ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
      } ${isDisabled ? 'cursor-not-allowed opacity-50' : 'hover:opacity-80'} ${className}`}
    >
      {children}
    </span>
  );
}
