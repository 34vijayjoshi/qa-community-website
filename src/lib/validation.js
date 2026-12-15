/** Shared form validation helpers (pure, unit-tested). */
import { CATEGORIES, LIMITS } from './constants.js';
import { htmlToText, isSafeUrl } from './sanitize.js';
import { parseTags } from './utils.js';

export { isSafeUrl };

/** Visible text length of a rich-text/plain body. */
export function bodyTextLength(body, format) {
  if (!body) return 0;
  return (format === 'html' ? htmlToText(body) : String(body)).trim().length;
}

export function validateQuestion({ title, description, format, category, tagsInput, images }) {
  const errors = {};
  const t = String(title || '').trim();
  if (!t) errors.title = 'Please enter a question title.';
  else if (t.length < LIMITS.titleMin)
    errors.title = `Title is too short — use at least ${LIMITS.titleMin} characters so others understand your question.`;
  else if (t.length > LIMITS.titleMax)
    errors.title = `Title must be ${LIMITS.titleMax} characters or fewer.`;

  if (bodyTextLength(description, format) > LIMITS.descriptionMax)
    errors.description = `Details must be ${LIMITS.descriptionMax} characters or fewer.`;

  if (!CATEGORIES.includes(category)) errors.category = 'Please choose a category.';

  const tags = parseTags(tagsInput);
  if (tags.length > LIMITS.maxTags)
    errors.tags = `Use at most ${LIMITS.maxTags} tags.`;
  else if (tags.some((tag) => tag.length > LIMITS.tagMaxLength))
    errors.tags = `Each tag must be ${LIMITS.tagMaxLength} characters or fewer.`;
  else if (tags.some((tag) => !/^[a-z0-9][a-z0-9-]*$/.test(tag)))
    errors.tags = 'Tags may only contain lowercase letters, numbers and hyphens.';

  const imageError = validateImages(images);
  if (imageError) errors.images = imageError;

  return { errors, tags, valid: Object.keys(errors).length === 0 };
}

export function validateAnswer({ body, format, images }) {
  const errors = {};
  const length = bodyTextLength(body, format);
  const hasImages = Array.isArray(images) && images.length > 0;
  if (length < LIMITS.answerMin && !hasImages)
    errors.body = `Please write an answer of at least ${LIMITS.answerMin} characters.`;
  else if (length > LIMITS.answerMax)
    errors.body = `Answer must be ${LIMITS.answerMax} characters or fewer.`;
  const imageError = validateImages(images);
  if (imageError) errors.images = imageError;
  return { errors, valid: Object.keys(errors).length === 0 };
}

export function validateProfile({ name, bio }) {
  const errors = {};
  if (!String(name || '').trim()) errors.name = 'Please enter a display name.';
  else if (String(name).trim().length > LIMITS.nameMax)
    errors.name = `Name must be ${LIMITS.nameMax} characters or fewer.`;
  if (String(bio || '').length > LIMITS.bioMax)
    errors.bio = `Bio must be ${LIMITS.bioMax} characters or fewer.`;
  return { errors, valid: Object.keys(errors).length === 0 };
}

const IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=]+$/;

export function isValidImageDataUrl(src) {
  return (
    typeof src === 'string' &&
    src.length <= LIMITS.imageDataUrlMax &&
    IMAGE_DATA_URL.test(src)
  );
}

export function validateImages(images) {
  if (!images || images.length === 0) return '';
  if (!Array.isArray(images)) return 'Attachments are invalid.';
  if (images.length > LIMITS.maxImagesPerPost)
    return `Attach at most ${LIMITS.maxImagesPerPost} images per post.`;
  if (images.some((img) => !img || !isValidImageDataUrl(img.src)))
    return 'One of the attached images is invalid or too large. Remove it and try again.';
  if (images.some((img) => String(img.alt || '').length > LIMITS.imageAltMax))
    return `Image descriptions must be ${LIMITS.imageAltMax} characters or fewer.`;
  return '';
}

/** Validate a file chosen for attachment before processing. */
export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type))
    return 'Please choose a PNG, JPG, WebP or GIF image.';
  if (file.size > LIMITS.imageFileMaxBytes)
    return `Image is too large — please choose one under ${Math.round(LIMITS.imageFileMaxBytes / 1024 / 1024)} MB. It will be compressed before saving.`;
  return '';
}

export function validateLinkUrl(url) {
  const value = String(url || '').trim();
  if (!value) return 'Enter a link URL.';
  if (!isSafeUrl(value) || value.startsWith('#'))
    return 'Links must start with https://, http:// or mailto:.';
  return '';
}
