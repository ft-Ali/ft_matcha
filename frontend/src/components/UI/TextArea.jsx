export default function Textarea({ className = '', ...props }) {
  return (
    <textarea
      className={`min-h-[80px] w-full resize-y rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink-500 ${className}`}
      {...props}
    />
  );
}
