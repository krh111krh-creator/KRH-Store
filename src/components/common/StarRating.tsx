import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (next: number) => void;
  size?: 'sm' | 'md' | 'lg';
  showNumeric?: boolean;
  count?: number;
}

export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  size = 'sm',
  showNumeric = false,
  count,
}) => {
  const iconClass =
    size === 'lg' ? 'h-6 w-6' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex items-center gap-0.5" dir="ltr">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(value);
          if (onChange) {
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                aria-label={`Rate ${star} out of 5`}
                className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-accent/40"
              >
                <Star
                  className={`${iconClass} ${
                    filled ? 'fill-amber-400 text-amber-400' : 'text-fg-muted/50'
                  }`}
                />
              </button>
            );
          }

          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled ? 'fill-amber-400 text-amber-400' : 'text-fg-muted/35'
              }`}
            />
          );
        })}
      </div>

      {showNumeric && (
        <span className="text-xs font-semibold text-fg-secondary">
          {Number(value).toFixed(1)}
          {typeof count === 'number' && (
            <span className="ms-1 text-fg-muted">({count})</span>
          )}
        </span>
      )}
    </div>
  );
};
