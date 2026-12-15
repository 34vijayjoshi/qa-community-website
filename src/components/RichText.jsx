import { useMemo } from 'react';
import { plainTextToHtml, sanitizeHtml } from '../lib/sanitize.js';

/**
 * Renders a post body. SECURITY: dangerouslySetInnerHTML below only ever
 * receives output of sanitizeHtml() (rich format) or plainTextToHtml()
 * (legacy plain text, escaped by construction) — never raw user HTML.
 */
export default function RichText({ body, format, className = '' }) {
  const html = useMemo(() => {
    if (!body) return '';
    return format === 'html' ? sanitizeHtml(body) : plainTextToHtml(body);
  }, [body, format]);
  if (!html) return null;
  return (
    <div
      className={`rich-text ${className}`}
      // eslint-disable-next-line react/no-danger -- sanitized above, see contract
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** Responsive image gallery for post attachments. */
export function PostImages({ images, className = '' }) {
  if (!images || images.length === 0) return null;
  return (
    <div className={`mt-3 grid gap-2 ${images.length > 1 ? 'sm:grid-cols-2' : ''} ${className}`}>
      {images.map((img) => (
        <figure key={img.id} className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800">
          <img
            src={img.src}
            alt={img.alt || 'Attached image'}
            loading="lazy"
            className="max-h-96 w-full object-cover"
          />
          {img.alt && (
            <figcaption className="bg-stone-50 px-3 py-1.5 text-xs text-stone-500 dark:bg-stone-800/60 dark:text-stone-400">
              {img.alt}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}
