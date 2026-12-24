"use client";
import { useContext } from "react";
import { TabState } from "./TabState";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./NavLinks";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const { historyPath, logPath } = useContext(TabState);
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label="Primary"
    >
      <div className="mx-auto flex max-w-2xl">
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
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium transition-colors",
                active ? "bg-accent text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
