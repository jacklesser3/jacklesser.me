import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Jack Lesser | Résumé" },
  description: "Jack Lesser’s experience in event marketing, community programs, and creative operations.",
};

const experience = [
  {
    company: "Bitcoin Park",
    dates: "April 2025 – Present",
    role: "General Manager, Austin | Operations Lead & Chief of Staff",
    highlights: [
      "Lead Austin operations and oversee Bitcoin Park’s event marketing and media across web, social, and live production.",
      "Helped deliver six summits across Austin and Nashville in 2026. Managed budgets, vendors, and guest experience for both Austin summits, finishing a combined 22% below plan.",
    ],
  },
  {
    company: "Imagine IF",
    dates: "September 2025 – Present",
    role: "Speaker Operations & Digital Campaigns | Bitcoin Park",
    highlights: [
      "Led a 15-person production team for a summit with 1,000+ attendees. Managed speakers, two stages, and security, coordinating 36 interviews alongside 33 sessions over two days.",
      "Designed the summit website and digital campaign and led graphics, social publishing, and on-site content capture.",
    ],
  },
  {
    company: "Tangents",
    dates: "June 2026 – Present",
    role: "Executive Producer | Bitcoin Park media portfolio",
    highlights: [
      "Launched a weekly live show on AI, energy, and Bitcoin. Led the Tangents Daily rebrand and created its brand guidelines.",
      "Lead daily editorial, sponsor placements, and publishing, with 26% year-over-year audience growth and a 31% email open rate.",
    ],
  },
  {
    company: "AI Freedom Lab",
    dates: "January 2026 – Present",
    role: "Experience Operations | Bitcoin Park",
    highlights: [
      "Built operations for AI Hack for Freedom, now a quarterly hackathon series with partners in Austin, Nashville, Washington, DC, and San Francisco.",
      "Co-created Sovereign AI Club, a free Austin meetup focused on local and sovereign AI.",
    ],
  },
  {
    company: "Deloitte",
    dates: "July 2021 – April 2025",
    role: "Human Capital Analyst → Consultant",
    highlights: [
      "Led software-adoption training and communications for 600+ sales representatives in an $8B sales organization at a global technology leader.",
      "Owned work activity research and analysis informing organization design for a 1,300-person healthcare revenue cycle operation.",
      "Partnered with global People Operations and HR Technology teams to redesign HR processes across seven business units at a leading technology company.",
    ],
  },
];

export default function ResumePage() {
  return (
    <article className="container-narrow py-12 text-base leading-relaxed">
      <header>
        <h1 className="text-5xl">Jack Lesser</h1>
        <p className="mt-3 text-xl">Events, Community &amp; Marketing</p>
        <p>Austin, TX</p>
        <ul className="mt-4 flex flex-wrap gap-x-5">
          <li><a className="inline-flex min-h-11 items-center underline" href="mailto:jacklesser44@gmail.com">Email</a></li>
          <li><a className="inline-flex min-h-11 items-center underline" href="https://www.linkedin.com/in/jacklesser/">LinkedIn</a></li>
          <li><a className="inline-flex min-h-11 items-center underline" href="/documents/Jack_Lesser_2026_Resume.pdf">Download résumé (PDF)</a></li>
        </ul>
      </header>
      <h2 className="mt-8 text-3xl">Experience</h2>
      {experience.map(({ company, dates, role, highlights }) => (
        <section key={company} className="mt-6">
          <h3 className="text-2xl">{company}</h3>
          <p className="font-medium">{role}</p>
          <p className="text-[var(--color-text-muted)]">{dates}</p>
          <ul className="mt-2 list-disc space-y-2 ps-5">
            {highlights.map(highlight => <li key={highlight}>{highlight}</li>)}
          </ul>
        </section>
      ))}
      <h2 className="mt-8 text-3xl">Core capabilities</h2>
      <p className="mt-2">Event strategy and delivery, community partnerships, budget and vendor management, digital campaigns and media, and program management.</p>
      <h2 className="mt-8 text-3xl">Tools</h2>
      <p className="mt-2">Riverside, Restream, Adobe Lightroom, Canva, Affinity, Claude Code, and Codex.</p>
      <h2 className="mt-8 text-3xl">Certifications</h2>
      <ul className="mt-2 list-disc space-y-2 ps-5">
        <li>Yoga, 300-hour Kest and 200-hour Vinyasa (2025)</li>
        <li>Blockchain Business Foundations (2023)</li>
        <li>Deloitte Technology Guild: Blockchain (2023)</li>
      </ul>
      <h2 className="mt-8 text-3xl">Education</h2>
      <p className="mt-2">Indiana University Bloomington, Kelley School of Business. Bachelor’s degree in Marketing, 2017–2021.</p>
      <h2 className="mt-8 text-3xl">Collaborations</h2>
      <p className="mt-2">Human Rights Foundation (HRF), Origin Seoul, Bitcoin Beach Foundation, Mercatus Center, Cholla Inc., Higher Ground Yoga, Finite Computer, and The Atlas Institute.</p>
    </article>
  );
}
