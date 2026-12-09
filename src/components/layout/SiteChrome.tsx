"use client";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const route = pathname.replace(/\/$/, "") || "/";
  const isPortfolio = route === "/" || route === "/preview";
  const showChrome = !isPortfolio && route !== "/connect" && route !== "/shelf";

  return (
    <>
      {(showChrome || isPortfolio) && (
        <a className="skip-link" href={isPortfolio ? "#jp-top" : "#main-content"}>Skip to content</a>
      )}
      {showChrome && <Header key={route} />}
      <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
      {showChrome && <Footer />}
    </>
  );
}
