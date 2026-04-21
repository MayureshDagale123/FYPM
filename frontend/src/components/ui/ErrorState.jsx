import { FiAlertCircle } from 'react-icons/fi';
import Button from './Button';

export default function ErrorState({
  message = 'Something went wrong',
  onRetry,
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <FiAlertCircle className="w-10 h-10 text-red-400 mb-3" aria-hidden="true" />
      <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
