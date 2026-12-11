import NavbarLogo from "@/components/shared/navbar/NavbarLogo";
import FooterSocials from "./FooterSocials";

export default function FooterBrand() {
  return (
    <div className="max-w-sm">
      <NavbarLogo />
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        Your favorite pizza, freshly prepared and delivered with care.
      </p>
      <div className="mt-5">
        <FooterSocials />
      </div>
    </div>
  );
}
