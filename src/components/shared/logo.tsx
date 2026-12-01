import { cn } from "@/lib/utils";
import { APP_NAME } from "@/config/app";

type LogoProps = {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
};

const sizeMap = {
  sm: { icon: 28, text: "text-lg" },
  md: { icon: 36, text: "text-2xl" },
  lg: { icon: 48, text: "text-3xl" },
  xl: { icon: 72, text: "text-4xl" },
} as const;

export function Logo({
  className,
  showWordmark = true,
  size = "md",
}: LogoProps) {
  const s = sizeMap[size];
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="12"
          className="fill-primary"
        />
        <circle
          cx="24"
          cy="24"
          r="11"
          className="stroke-primary-foreground"
          strokeWidth="2.5"
          fill="none"
        />
        <path
          d="M24 16v8.5l5 3"
          className="stroke-primary-foreground"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M36 10v8M32 14h8"
          className="stroke-primary-foreground"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark ? (
        <span
          className={cn(
            "font-semibold tracking-tight text-foreground",
            s.text,
          )}
        >
          Horas<span className="text-primary">+</span>
          <span className="sr-only">{APP_NAME}</span>
        </span>
      ) : null}
    </div>
  );
}
