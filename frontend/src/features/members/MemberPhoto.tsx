export function MemberPhoto({ name, url, className }: { name: string; url: string | null; className: string }) {
  if (url) return <img src={url} alt="" className={`shrink-0 rounded-lg object-cover ${className}`} />;
  const initials = name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <span aria-hidden className={`grid shrink-0 place-items-center rounded-lg bg-brand-soft font-display text-brand-text ${className}`}>{initials}</span>;
}
