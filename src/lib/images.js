/**
 * Image attachment processing + storage-usage estimation.
 * Images are downscaled/compressed in the browser and stored as data URLs
 * inside LocalStorage — nothing is uploaded anywhere.
 */
import { LIMITS } from './constants.js';
import { validateImageFile } from './validation.js';
import { makeId } from './utils.js';

/**
 * Validate + compress an image file to a JPEG data URL no larger than
 * LIMITS.imageMaxDimension on its longest side. Resolves {id, src, alt}.
 */
export function processImageFile(file, alt = '') {
  return new Promise((resolve, reject) => {
    const error = validateImageFile(file);
    if (error) return reject(new Error(error));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a valid image.'));
      img.onload = () => {
        try {
          const max = LIMITS.imageMaxDimension;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          // White background so transparent PNGs don't turn black as JPEG.
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          let src = canvas.toDataURL('image/jpeg', 0.82);
          // If still huge (very detailed photo), step quality down.
          let quality = 0.7;
          while (src.length > LIMITS.imageDataUrlMax && quality >= 0.4) {
            src = canvas.toDataURL('image/jpeg', quality);
            quality -= 0.15;
          }
          if (src.length > LIMITS.imageDataUrlMax) {
            return reject(
              new Error('That image is too detailed to store locally even after compression. Try a smaller image.'),
            );
          }
          resolve({
            id: makeId('img'),
            src,
            alt: String(alt || file.name.replace(/\.[^.]+$/, '')).slice(0, LIMITS.imageAltMax),
          });
        } catch {
          reject(new Error('Could not process that image.'));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/** Approximate bytes used by a data object when JSON-serialised. */
export function estimateDataBytes(data) {
  try {
    return new Blob([JSON.stringify(data)]).size;
  } catch {
    return JSON.stringify(data).length;
  }
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/** LocalStorage is typically capped around 5 MB per origin. */
export const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024;

export function storageUsage(data) {
  const bytes = estimateDataBytes(data);
  return {
    bytes,
    quota: STORAGE_QUOTA_BYTES,
    percent: Math.min(100, Math.round((bytes / STORAGE_QUOTA_BYTES) * 100)),
    label: `${formatBytes(bytes)} of ~${formatBytes(STORAGE_QUOTA_BYTES)}`,
  };
}
