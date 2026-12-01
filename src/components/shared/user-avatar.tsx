import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function UserAvatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <Avatar className="size-11 border border-border">
      <AvatarFallback className="bg-primary/10 font-semibold text-primary">
        {initials || "?"}
      </AvatarFallback>
    </Avatar>
  );
}
