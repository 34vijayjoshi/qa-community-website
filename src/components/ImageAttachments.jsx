import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { LIMITS } from '../lib/constants.js';
import { processImageFile } from '../lib/images.js';

/**
 * Attach images to a post. Files are validated, downscaled and compressed
 * in the browser, then stored as data URLs in LocalStorage.
 */
export default function ImageAttachments({ images, onChange, error, toast }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const onPick = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    if (!files.length) return;
    if (images.length + files.length > LIMITS.maxImagesPerPost) {
      toast(`Attach at most ${LIMITS.maxImagesPerPost} images per post.`, 'error');
      return;
    }
    setBusy(true);
    try {
      const processed = [];
      for (const file of files) {
        // Sequential so one bad file reports clearly.
        processed.push(await processImageFile(file));
      }
      onChange([...images, ...processed]);
      toast('Image attached. It will be stored only in this browser.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const updateAlt = (id, alt) =>
    onChange(images.map((img) => (img.id === id ? { ...img, alt } : img)));
  const remove = (id) => onChange(images.filter((img) => img.id !== id));

  return (
    <div>
      <span className="label">Images (optional, up to {LIMITS.maxImagesPerPost})</span>
      {images.length > 0 && (
        <ul className="mb-3 grid gap-3 sm:grid-cols-2">
          {images.map((img) => (
            <li key={img.id} className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800">
              <div className="relative">
                <img src={img.src} alt={img.alt || 'Attached image preview'} className="h-36 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => remove(img.id)}
                  aria-label="Remove this image"
                  className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white transition hover:bg-black/80"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <label className="sr-only" htmlFor={`alt-${img.id}`}>Image description (alt text)</label>
              <input
                id={`alt-${img.id}`}
                className="input !rounded-none !border-0"
                placeholder="Describe this image (alt text)"
                maxLength={LIMITS.imageAltMax}
                value={img.alt}
                onChange={(e) => updateAlt(img.id, e.target.value)}
              />
            </li>
          ))}
        </ul>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={onPick}
        aria-label="Attach images"
      />
      <button
        type="button"
        className="btn-outline"
        disabled={busy || images.length >= LIMITS.maxImagesPerPost}
        onClick={() => fileRef.current?.click()}
      >
        <ImagePlus className="h-4 w-4" aria-hidden="true" />
        {busy ? 'Processing image…' : 'Attach image'}
      </button>
      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
        PNG/JPG/WebP/GIF up to 8 MB. Images are compressed and stored only in
        this browser&apos;s LocalStorage — they count toward its ~5 MB limit.
      </p>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
