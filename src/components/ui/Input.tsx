export function Input({
  label,
  className = '',
  ...props
}: { label?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      {label && (
        <span className="block text-sm font-medium text-neutral-700 mb-1.5">
          {label}
        </span>
      )}
      <input
        className={`w-full px-4 py-2.5 text-base bg-white border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-400 transition-colors focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 ${className}`}
        {...props}
      />
    </label>
  );
}

export function Textarea({
  label,
  className = '',
  ...props
}: { label?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block">
      {label && (
        <span className="block text-sm font-medium text-neutral-700 mb-1.5">
          {label}
        </span>
      )}
      <textarea
        className={`w-full px-4 py-2.5 text-base bg-white border border-neutral-200 rounded-xl text-neutral-900 placeholder:text-neutral-400 transition-colors focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 resize-none ${className}`}
        {...props}
      />
    </label>
  );
}

export function Select({
  label,
  className = '',
  children,
  ...props
}: { label?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block">
      {label && (
        <span className="block text-sm font-medium text-neutral-700 mb-1.5">
          {label}
        </span>
      )}
      <select
        className={`w-full px-4 py-2.5 text-base bg-white border border-neutral-200 rounded-xl text-neutral-900 transition-colors focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}
