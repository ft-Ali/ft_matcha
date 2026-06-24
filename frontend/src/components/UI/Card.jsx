export function Card({ children, className = '', ...props }) {
  return (
    <div className={`rounded-2xl bg-white shadow-lg ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '', ...props }) {
  return (
    <div className={`border-b border-gray-100 p-6 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardContent({ children, className = '', ...props }) {
  return (
    <div className={`p-6 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '', ...props }) {
  return (
    <h3 className={`mb-4 text-2xl font-bold text-gray-800 ${className}`} {...props}>
      {children}
    </h3>
  );
}
