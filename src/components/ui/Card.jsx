import { classNames } from '@/lib/utils';

export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={classNames(
        'rounded-2xl bg-white ring-1 ring-slate-200/70 shadow-sm',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '', action }) {
  return (
    <div className={classNames('flex items-center justify-between px-6 py-4 border-b border-slate-100', className)}>
      <div>{children}</div>
      {action}
    </div>
  );
}

export function CardBody({ children, className = '', ...props }) {
  return (
    <div className={classNames('px-6 py-5', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return <h3 className={classNames('text-base font-semibold text-slate-900', className)}>{children}</h3>;
}

export default Card;
