export default function Avatar({ name = "", src, size = 40 }: { name?: string; src?: string; size?: number }) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  const style = { width: size, height: size };
  return src ? (
    <img src={src} alt={name} style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <div style={{ ...style, fontSize: size * 0.4 }} className="flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
      {initials || "?"}
    </div>
  );
}