const elevationClasses = {
  flat:     'shadow-flat',
  raised:   'shadow-raised',
  floating: 'shadow-floating',
};

const paddingClasses = {
  none: '',
  sm:   'p-3',
  md:   'p-5',
  lg:   'p-6',
};

const baseClasses =
  'bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700';

export default function Card({
  elevation = 'raised',
  padding = 'md',
  className = '',
  children,
  ...props
}) {
  const elevationClass = elevationClasses[elevation] ?? elevationClasses.raised;
  const paddingClass = paddingClasses[padding] ?? paddingClasses.md;

  const combinedClassName = [
    baseClasses,
    elevationClass,
    paddingClass,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={combinedClassName} {...props}>
      {children}
    </div>
  );
}
