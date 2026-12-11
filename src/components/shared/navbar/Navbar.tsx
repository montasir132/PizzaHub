import { Suspense } from "react";
import NavbarContent from "./NavbarContent";
import NavbarMotion from "./NavbarMotion";
import NavbarSkeleton from "./NavbarSkeleton";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-background px-3 pt-3 sm:px-6">
      <NavbarMotion>
        <Suspense fallback={<NavbarSkeleton />}>
          <NavbarContent />
        </Suspense>
      </NavbarMotion>
    </header>
  );
}
