import { initials } from '../lib/utils.js';

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-20 w-20 text-2xl',
};

export default function Avatar({ name, src, size = 'md' }) {
  const cls = `${SIZES[size] || SIZES.md} shrink-0 rounded-full object-cover`;
  if (src) {
    return <img src={src} alt={name ? `${name}'s profile picture` : 'Profile picture'} className={cls} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`${cls} flex items-center justify-center bg-brand-500 font-semibold text-white`}
    >
      {initials(name)}
    </span>
  );
}
