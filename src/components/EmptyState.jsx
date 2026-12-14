export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="card animate-fade-up flex flex-col items-center px-6 py-12 text-center">
      {Icon && (
        <span className="rounded-full bg-stone-100 p-3 dark:bg-stone-800">
          <Icon className="h-7 w-7 text-stone-400" aria-hidden="true" />
        </span>
      )}
      <h2 className="mt-4 font-serif text-lg font-bold text-stone-800 dark:text-stone-100">
        {title}
      </h2>
      <p className="mt-1 max-w-sm text-sm text-stone-500 dark:text-stone-400">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
