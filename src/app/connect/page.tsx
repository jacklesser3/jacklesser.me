import type { Metadata } from "next";
import Image from "next/image";
import { socialLinks } from "@/components/layout/socialLinks";
import { SignalContact } from "./SignalContact";
import styles from "./connect.module.css";

export const metadata: Metadata = {
  title: { absolute: "Connect with Jack Lesser" },
  description: "Send me a note or find me on social.",
  alternates: { canonical: "/connect" },
  openGraph: {
    title: "Connect with Jack Lesser",
    description: "Send me a note or find me on social.",
    url: "/connect",
  },
};

const details: Record<string, string> = {
  Email: "jacklesser44@gmail.com",
  X: "@jacklesser_",
  Instagram: "@jacklesser_",
  LinkedIn: "Jack Lesser",
  Substack: "Timeless Practice",
  YouTube: "@timeless.practice",
  GitHub: "@jacklesser3",
};
const order = ["Email", "Signal", "X", "Instagram", "LinkedIn", "Substack", "YouTube", "GitHub"];

export default function ConnectPage() {
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <header className={styles.profile}>
          <div className={styles.wordmark}><a href="/" className={styles.backLink}>← Back to main site</a><span className={styles.connectLabel}>/ CONNECT</span></div>
          <div className={styles.identity}><div className={styles.portrait}><Image src="/portfolio/photos/jack-lesser-peru.jpg" alt="Jack Lesser in Peru" width={96} height={96} priority /></div>
          <div className={styles.identityCopy}><p className={styles.eyebrow}>GREAT TO MEET YOU</p>
          <h1>Jack Lesser<span>.</span></h1>
          <p className={styles.intro}>Let’s stay in touch.</p></div></div>
          <a className={styles.save} href="/jack-lesser.vcf">
            <span aria-hidden="true">＋</span> Save my contact
          </a>
        </header>
        <nav aria-label="Connect with Jack" className={styles.links}>
          <a className={styles.link} href="tel:+17819157741">
            <span className={styles.icon} aria-hidden="true">☎</span>
            <span className={styles.label}>Call me<small>(781) 915-7741</small></span>
            <span className={styles.action}>Call →</span>
          </a>
          {order.map(name => {
            if (name === "Signal") return <SignalContact key={name} />;

            const link = socialLinks.find(item => item.name === name)!;
            return (
              <a key={name} className={styles.link} href={link.href} target={name === "Email" ? undefined : "_blank"} rel={name === "Email" ? undefined : "noopener noreferrer"}>
                <span className={styles.icon}>{link.icon}</span>
                <span className={styles.label}><span>{link.name}</span><small>{details[name]}</small></span>
                <span className={styles.action}>{name === "Email" ? "Say hello →" : "View profile ↗"}</span>
              </a>
            );
          })}
        </nav>
        <footer className={styles.footer}>
          <nav className={styles.socialRow} aria-label="Email and social profiles" data-social-row="true">
            {socialLinks.map(({name, href, icon}) => (
              <a key={name} href={href} aria-label={name} title={name}
                target={name === "Email" ? undefined : "_blank"}
                rel={name === "Email" ? undefined : "noopener noreferrer"}>
                {icon}
              </a>
            ))}
          </nav>
          <a href="/">Explore my work <span aria-hidden="true">↗</span></a>
          <a href="/" className={styles.monogram} aria-label="Jack Lesser — main site">JL</a>
        </footer>
      </div>
    </div>
  );
}
