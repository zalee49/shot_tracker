"use client";
import { useContext } from "react";
import { TabState } from "./TabState";

import { Coffee, History, ChartLine } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/", label: "Log", icon: Coffee },
  { href: "/history", label: "History", icon: History },
  { href: "/beans", label: "Beans", icon: ChartLine },
] as const;

export function NavLinks() {
  const { historyPath, logPath } = useContext(TabState);
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || (href === "/history" && pathname.startsWith("/history/"));
        return (
          <Link
            key={href}
            href={
              href === "/history"
                ? historyPath
                : href === "/" && pathname === "/beans"
                  ? logPath
                  : href
            }
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
