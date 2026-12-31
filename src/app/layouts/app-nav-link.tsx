import { NavLink } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export function AppNavLink({
  to,
  label,
  icon: Icon,
}: Readonly<{ to: string; label: string; icon: LucideIcon }>) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "h-8 shrink-0 gap-1.5 whitespace-nowrap px-2 text-xs sm:text-sm",
          isActive && "border-primary bg-accent text-accent-foreground",
        )
      }
    >
      <Icon className="size-3.5" aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  );
}
