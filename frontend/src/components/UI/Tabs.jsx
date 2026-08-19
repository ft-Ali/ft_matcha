import { Children, cloneElement, isValidElement } from 'react';

export function Tabs({ value: activeValue, onValueChange, children, className = '', ...props }) {
  return (
    <div className={className} {...props}>
      {Children.map(children, (child) => (
        isValidElement(child) ? cloneElement(child, { activeValue, onValueChange }) : child
      ))}
    </div>
  );
}

export function TabsList({ children, activeValue, onValueChange, className = '', ...props }) {
  const layout = /\b(grid|flex)\b/.test(className) ? '' : 'flex space-x-2';
  return (
    <div className={`${layout} ${className}`.trim()} {...props}>
      {Children.map(children, (child) => (
        isValidElement(child) ? cloneElement(child, { activeValue, onValueChange }) : child
      ))}
    </div>
  );
}

export function TabsTrigger({ value, children, activeValue, onValueChange, className = '', ...props }) {
  const isActive = value === activeValue;

  return (
    <button
      type="button"
      className={`${className} ${isActive ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white' : 'bg-transparent text-gray-700'}`}
      onClick={() => onValueChange(value)}
      {...props}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value, children, activeValue, className = '', ...props }) {
  if (value !== activeValue) return null;

  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}
