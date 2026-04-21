const baseClasses =
  'bg-gray-200 dark:bg-gray-700 animate-shimmer relative overflow-hidden';

export default function Skeleton({
  width = 'w-full',
  height = 'h-4',
  rounded = 'rounded-md',
  className = '',
}) {
  const combinedClassName = [baseClasses, width, height, rounded, className]
    .filter(Boolean)
    .join(' ');

  return <div className={combinedClassName} aria-hidden="true" />;
}

function SkeletonCard({ count = 1 }) {
  const cards = Array.from({ length: count }, (_, i) => (
    <div
      key={i}
      className="rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-5"
    >
      {/* Header bar */}
      <Skeleton width="w-1/2" height="h-5" rounded="rounded-md" className="mb-4" />
      {/* Three text lines */}
      <Skeleton width="w-full" height="h-3" rounded="rounded-md" className="mb-2" />
      <Skeleton width="w-5/6" height="h-3" rounded="rounded-md" className="mb-2" />
      <Skeleton width="w-4/6" height="h-3" rounded="rounded-md" />
    </div>
  ));

  if (count === 1) return cards[0];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {cards}
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 py-3 px-4 border-b border-gray-100 dark:border-gray-700">
      {/* Circle avatar */}
      <Skeleton width="w-8" height="h-8" rounded="rounded-full" className="flex-shrink-0" />
      {/* Text bars */}
      <div className="flex-1 space-y-2">
        <Skeleton width="w-1/3" height="h-3" rounded="rounded-md" />
        <Skeleton width="w-1/2" height="h-3" rounded="rounded-md" />
      </div>
    </div>
  );
}

function SkeletonText({ lines = 3 }) {
  const widths = ['w-full', 'w-5/6', 'w-4/6', 'w-3/4', 'w-2/3'];

  return (
    <div className="space-y-2">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          width={widths[i % widths.length]}
          height="h-3"
          rounded="rounded-md"
        />
      ))}
    </div>
  );
}

Skeleton.Card = SkeletonCard;
Skeleton.Row = SkeletonRow;
Skeleton.Text = SkeletonText;
