import { Children, cloneElement } from 'react';

export function Tabs({ value, onValueChange, children, className = '', ...props }) {
  return (
    <div className={className} {...props}>
      {Children.map(children, (child) => cloneElement(child, { value, onValueChange }))}
    </div>
  );
}

export function TabsList({ children, className = '', ...props }) {
  return (
    <div className={`flex space-x-2 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function TabsTrigger({ value: tabValue, children, value, onValueChange, className = '', ...props }) {
  const isActive = tabValue === value;

  return (
    <button
      type="button"
      className={`${className} ${isActive ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white' : 'bg-transparent text-gray-700'}`}
      onClick={() => onValueChange(tabValue)}
      {...props}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value: tabValue, children, value, className = '', ...props }) {
  if (tabValue !== value) return null;

  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}
