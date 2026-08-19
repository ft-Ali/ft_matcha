const VARIANTS = {
  default: 'bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-600 hover:to-purple-700',
  outline: 'border border-purple-200 bg-white text-purple-700 hover:bg-purple-50',
  ghost: 'bg-transparent text-purple-600 hover:bg-purple-50 shadow-none',
  destructive: 'bg-red-500 text-white hover:bg-red-600',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-6 py-2 rounded-full',
  lg: 'px-8 py-3 text-lg rounded-full',
};

export default function Button({
  children,
  className = '',
  variant = 'default',
  size = 'md',
  ...props
}) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] || VARIANTS.default} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
