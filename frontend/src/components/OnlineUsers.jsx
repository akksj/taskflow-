export default function OnlineUsers({ users = [] }) {
  // Deduplicate by userId in case a user has multiple tabs open
  const uniqueUsers = Array.from(
    new Map(users.map((u) => [u.userId || u.socketId, u])).values()
  );

  if (uniqueUsers.length === 0) return null;

  const visible = uniqueUsers.slice(0, 4);
  const extra = uniqueUsers.length - visible.length;

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center -space-x-2">
        {visible.map((u) => (
          <div key={u.userId || u.socketId} className="relative group">
            <img
              src={
                u.avatar ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name || 'U')}&background=6366f1&color=fff`
              }
              alt={u.name}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-white dark:ring-dark-900"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white dark:border-dark-900 rounded-full" />
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 bg-dark-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-20">
              {u.name} (Online)
            </div>
          </div>
        ))}
        {extra > 0 && (
          <div className="w-8 h-8 rounded-full bg-dark-200 dark:bg-dark-700 text-dark-700 dark:text-dark-200 text-xs font-semibold flex items-center justify-center ring-2 ring-white dark:ring-dark-900">
            +{extra}
          </div>
        )}
      </div>
      <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 font-medium bg-green-50 dark:bg-green-900/20 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
        {uniqueUsers.length} online
      </span>
    </div>
  );
}
