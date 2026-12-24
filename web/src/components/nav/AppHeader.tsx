import Link from "next/link";
import { BeanMark } from "./BeanMark";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 hidden md:block border-b bg-card">
      <div className="mx-auto flex h-14 md:h-16 max-w-5xl md:px-7 items-center gap-3 px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2.5">
          <span className="grid size-8 place-items-center rotate-30 text-[#f2a65a]">
            <BeanMark className="size-8" />
          </span>
          <span className="text-base md:text-lg font-semibold tracking-tight">
            Zach&apos;s Espresso Tracker
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          <NavLinks />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
