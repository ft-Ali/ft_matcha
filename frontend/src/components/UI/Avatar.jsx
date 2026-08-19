import { useState } from 'react';

export function Avatar({ children, className = '', ...props }) {
  return (
    <div className={`relative flex shrink-0 overflow-hidden rounded-full ${className}`} {...props}>
      {children}
    </div>
  );
}

export function AvatarImage({ src, alt = '', className = '', ...props }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) return null;

  return (
    <img
      src={src}
      alt={alt}
      className={`aspect-square h-full w-full object-cover ${className}`}
      onError={() => setFailed(true)}
      {...props}
    />
  );
}

export function AvatarFallback({ children, className = '', ...props }) {
  return (
    <div
      className={`flex h-full w-full items-center justify-center bg-gradient-to-r from-pink-500 to-purple-600 font-bold text-white ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
