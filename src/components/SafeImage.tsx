import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0f1d35] via-[#0c1628] to-[#132944] text-sky-200 ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="h-8 w-8 text-sky-300/80" aria-hidden="true" />
        {fallbackLabel && (
          <span className="mt-2 px-4 text-center text-xs font-medium text-sky-100/80">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
