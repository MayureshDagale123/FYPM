import { useId } from 'react';

const labelClasses =
  'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';

const baseInputClasses =
  'w-full rounded-lg border bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors duration-150';

const normalBorderClasses =
  'border-gray-300 dark:border-gray-600 focus:ring-brand-500 focus:border-brand-500';

const errorBorderClasses =
  'border-red-500 focus:ring-red-500 focus:border-red-500';

const disabledClasses = 'opacity-50 cursor-not-allowed';

export default function Input({
  label,
  id,
  type = 'text',
  error,
  disabled,
  className = '',
  inputClassName = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const borderClass = error ? errorBorderClasses : normalBorderClasses;
  const stateClass = disabled ? disabledClasses : '';

  const combinedInputClassName = [
    baseInputClasses,
    borderClass,
    stateClass,
    inputClassName,
  ]
    .filter(Boolean)
    .join(' ');

  const renderInput = () => {
    if (type === 'textarea') {
      return (
        <textarea
          id={inputId}
          disabled={disabled}
          rows={4}
          className={`${combinedInputClassName} resize-y`}
          {...props}
        />
      );
    }

    if (type === 'select') {
      return (
        <select
          id={inputId}
          disabled={disabled}
          className={combinedInputClassName}
          {...props}
        >
          {children}
        </select>
      );
    }

    return (
      <input
        id={inputId}
        type={type}
        disabled={disabled}
        className={combinedInputClassName}
        {...props}
      />
    );
  };

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className={labelClasses}>
          {label}
        </label>
      )}
      {renderInput()}
      {error && (
        <p className="mt-1 text-xs text-red-500">{error}</p>
      )}
    </div>
  );
}
