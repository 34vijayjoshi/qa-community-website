import { UserPlus, UserCheck, Plus, Check } from 'lucide-react';

/** Follow/unfollow toggle for a topic (category/tag) or contributor. */
export default function FollowButton({ following, onToggle, label, kind = 'topic', small = false }) {
  const Icon = kind === 'author'
    ? (following ? UserCheck : UserPlus)
    : (following ? Check : Plus);
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={following}
      aria-label={following ? `Unfollow ${label}` : `Follow ${label}`}
      title={following ? `Following ${label} — tap to unfollow` : `Follow ${label}`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
        small ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
      } ${
        following
          ? 'bg-brand-50 text-brand-600 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-500/40'
          : 'bg-brand-500 text-white shadow-sm hover:bg-brand-600'
      }`}
    >
      <Icon className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      {following ? 'Following' : 'Follow'}
    </button>
  );
}
