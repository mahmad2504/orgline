export function Avatar({
  name,
  photoUrl,
  size = 32,
}: {
  name: string;
  photoUrl: string | null;
  size?: number;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const fontSize = Math.max(10, Math.round(size * 0.34));

  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={photoUrl}
        src={photoUrl}
        alt={name}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-semibold text-white"
      style={{ width: size, height: size, fontSize }}
    >
      {initials || "?"}
    </div>
  );
}
