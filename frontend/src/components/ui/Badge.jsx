const variantClasses = {
  blue:   'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  green:  'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  yellow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  red:    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  teal:   'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300',
  gray:   'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
};

const baseClasses =
  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';

export default function Badge({
  variant = 'gray',
  className = '',
  children,
  ...props
}) {
  const variantClass = variantClasses[variant] ?? variantClasses.gray;

  const combinedClassName = [baseClasses, variantClass, className]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={combinedClassName} {...props}>
      {children}
    </span>
  );
}

const statusVariantMap = {
  active:       'green',
  forming:      'blue',
  pending:      'yellow',
  approved:     'green',
  rejected:     'red',
  completed:    'purple',
  in_progress:  'teal',
  submitted:    'blue',
  under_review: 'yellow',
};

function formatStatus(status) {
  if (!status) return '';
  return status.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

export function StatusBadge({ status = '', className = '', ...props }) {
  const variant = statusVariantMap[status] ?? 'gray';

  return (
    <Badge variant={variant} className={className} {...props}>
      {formatStatus(status)}
    </Badge>
  );
}
