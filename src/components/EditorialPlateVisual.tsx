import React from 'react';
import type { EditorialMotif, EditorialPlateSpec } from '../data/dishImageRegistry.ts';

interface EditorialPlateVisualProps {
  dishName: string;
  cuisine: string;
  spec: EditorialPlateSpec;
  className?: string;
}

const MotifIllustration: React.FC<{ motif: EditorialMotif }> = ({ motif }) => {
  const shared = {
    viewBox: '0 0 120 120',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.35,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'w-20 h-20 text-[#9A7B3E] dark:text-[#D6B779]',
  };

  switch (motif) {
    case 'pizza':
      return (
        <svg {...shared} aria-hidden="true">
          <circle cx="60" cy="60" r="40" />
          <circle cx="60" cy="60" r="32" strokeDasharray="3 4" />
          <path d="M60 28 L60 92 M28 60 L92 60 M37 37 L83 83 M83 37 L37 83" opacity="0.55" />
          <circle cx="48" cy="46" r="3.5" />
          <circle cx="72" cy="49" r="3.5" />
          <circle cx="52" cy="73" r="3.5" />
          <circle cx="71" cy="70" r="3" />
        </svg>
      );
    case 'pasta':
      return (
        <svg {...shared} aria-hidden="true">
          <ellipse cx="60" cy="70" rx="38" ry="18" />
          <path d="M22 70 C22 86 98 86 98 70" />
          <path d="M38 66 C44 50 56 48 64 62 C70 50 80 54 82 66" />
          <path d="M44 70 C52 57 68 57 76 70" opacity="0.7" />
          <path d="M56 36 C54 42 58 45 56 50 M65 34 C63 40 67 43 65 48" opacity="0.6" />
        </svg>
      );
    case 'sushi':
      return (
        <svg {...shared} aria-hidden="true">
          <rect x="24" y="48" width="72" height="32" rx="4" />
          <path d="M20 84 L100 84" />
          <ellipse cx="44" cy="60" rx="11" ry="7" />
          <path d="M35 60 C40 53 48 53 53 60" />
          <ellipse cx="75" cy="60" rx="11" ry="7" />
          <path d="M66 60 C71 53 79 53 84 60" />
          <path d="M30 34 L94 42 M30 40 L94 34" opacity="0.7" />
        </svg>
      );
    case 'dimsum':
      return (
        <svg {...shared} aria-hidden="true">
          <ellipse cx="60" cy="74" rx="36" ry="14" />
          <path d="M24 74 L24 84 C24 94 96 94 96 84 L96 74" />
          <path d="M40 70 C40 57 55 57 55 70" />
          <path d="M62 69 C62 56 78 56 78 69" />
          <path d="M52 44 C50 49 54 51 52 56 M66 42 C64 47 68 49 66 54" opacity="0.6" />
        </svg>
      );
    case 'seafood':
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M60 30 C40 34 26 52 32 74 L60 88 L88 74 C94 52 80 34 60 30 Z" />
          <path d="M60 30 L60 88 M44 38 L54 84 M76 38 L66 84" opacity="0.65" />
          <path d="M46 88 L74 88" />
        </svg>
      );
    case 'steak':
      return (
        <svg {...shared} aria-hidden="true">
          <circle cx="60" cy="62" r="36" />
          <circle cx="60" cy="62" r="28" opacity="0.45" />
          <path d="M43 58 C43 46 74 44 76 58 C78 70 50 76 43 58 Z" />
          <path d="M48 56 L68 54 M50 63 L69 61" opacity="0.65" />
        </svg>
      );
    case 'kebab':
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M24 88 L96 32" />
          <rect x="42" y="61" width="12" height="10" rx="3" transform="rotate(-38 48 66)" />
          <rect x="57" y="49" width="12" height="10" rx="3" transform="rotate(-38 63 54)" />
          <rect x="72" y="37" width="12" height="10" rx="3" transform="rotate(-38 78 42)" />
          <path d="M34 90 L88 90" opacity="0.55" />
        </svg>
      );
    case 'taco':
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M26 76 C26 46 94 46 94 76 Z" />
          <path d="M34 68 C42 58 50 64 58 58 C66 64 74 58 84 68" opacity="0.7" />
          <path d="M22 82 L98 82" opacity="0.55" />
        </svg>
      );
    case 'pastry':
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M28 70 C28 50 48 42 60 42 C72 42 92 50 92 70 C82 76 38 76 28 70 Z" />
          <path d="M44 45 C46 56 46 66 44 73 M60 42 L60 74 M76 45 C74 56 74 66 76 73" opacity="0.65" />
          <path d="M22 82 L98 82" opacity="0.5" />
        </svg>
      );
    case 'coffee':
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M36 48 L80 48 L75 76 C73 82 43 82 41 76 Z" />
          <path d="M80 53 C90 53 90 67 78 67" />
          <path d="M28 84 L88 84" />
          <path d="M50 32 C48 37 52 39 50 44 M62 30 C60 35 64 37 62 42" opacity="0.65" />
        </svg>
      );
    case 'tea':
      return (
        <svg {...shared} aria-hidden="true">
          <circle cx="58" cy="64" r="21" />
          <path d="M37 58 C27 56 27 68 37 68" />
          <path d="M79 58 L91 50 L87 62" />
          <path d="M48 44 L68 44 M56 40 L60 40" />
          <path d="M36 88 L82 88" opacity="0.55" />
        </svg>
      );
    case 'cocktail':
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M34 38 L86 38 L60 68 Z" />
          <path d="M60 68 L60 92 M44 92 L76 92" />
          <circle cx="76" cy="34" r="7" opacity="0.7" />
          <path d="M46 48 L74 48" opacity="0.5" />
        </svg>
      );
    case 'juice':
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M42 36 L78 36 L72 90 L48 90 Z" />
          <circle cx="78" cy="36" r="9" opacity="0.7" />
          <path d="M55 24 L60 58" opacity="0.75" />
          <path d="M45 58 L75 58" opacity="0.5" />
        </svg>
      );
    case 'dessert':
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M32 76 C32 54 44 42 60 42 C76 42 88 54 88 76 Z" />
          <circle cx="60" cy="35" r="5" />
          <path d="M24 84 L96 84 M38 90 L82 90" opacity="0.65" />
        </svg>
      );
    case 'wok':
    case 'curry':
    default:
      return (
        <svg {...shared} aria-hidden="true">
          <path d="M26 58 L94 58 C92 78 78 86 60 86 C42 86 28 78 26 58 Z" />
          <path d="M38 86 L82 86" />
          <path d="M48 36 C46 42 50 45 48 50 M60 32 C58 38 62 41 60 46 M72 36 C70 42 74 45 72 50" opacity="0.65" />
        </svg>
      );
  }
};

export const EditorialPlateVisual: React.FC<EditorialPlateVisualProps> = ({
  dishName,
  cuisine,
  spec,
  className = '',
}) => {
  return (
    <div
      role="img"
      aria-label={`${dishName} — ${cuisine} tasting plate`}
      className={`relative w-full h-full overflow-hidden select-none bg-gradient-to-br ${spec.surfaceTintLight} dark:${spec.surfaceTintDark} ${className}`}
    >
      {/* Subtle architectural concentric tasting frame */}
      <div
        aria-hidden="true"
        className="absolute inset-3 rounded-lg border border-[#9A7B3E]/20 dark:border-[#D6B779]/20 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-35 dark:opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 44%, rgba(214, 183, 121, 0.22), transparent 64%)',
        }}
      />

      <div className="relative h-full w-full flex flex-col justify-between p-5">
        <div className="flex items-center justify-between gap-2 pr-10">
          <span className="text-[10px] tracking-[0.22em] uppercase font-medium text-[#7D6330] dark:text-[#D6B779]/90 truncate">
            {spec.houseOrigin}
          </span>
          <span className="font-mono-num text-[10px] tracking-widest text-[#6B655C] dark:text-[#969086]">
            {spec.monogram}
          </span>
        </div>

        <div className="flex items-center justify-center my-auto transition-transform duration-500 ease-out group-hover:scale-105">
          <div className="relative flex items-center justify-center w-24 h-24 rounded-full border border-[#9A7B3E]/25 dark:border-[#D6B779]/25 bg-white/35 dark:bg-black/25">
            <MotifIllustration motif={spec.motif} />
          </div>
        </div>

        <div className="text-center">
          <p className="text-[11px] tracking-wide text-[#5B544A] dark:text-[#CFC8BC]/85 truncate">
            {spec.keyNotes.length > 0 ? spec.keyNotes.join(' · ') : cuisine}
          </p>
        </div>
      </div>
    </div>
  );
};
