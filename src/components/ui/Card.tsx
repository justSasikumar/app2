import type { ReactNode, CSSProperties } from 'react';

export function Card({
  children,
  className = '',
  onClick,
  style,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  style?: CSSProperties;
}) {
  return (
    <div
      onClick={onClick}
      style={style}
      className={`bg-white rounded-2xl border border-neutral-200/80 shadow-card transition-all duration-200 ${onClick ? 'cursor-pointer hover:shadow-card-hover hover:border-primary-200 active:scale-[0.99]' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
