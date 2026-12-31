import { Link } from "react-router-dom";
import { Instagram, Mail, MapPin } from "lucide-react";

const columns = [
  {
    title: "Marketplace",
    links: [
      { label: "Academic books", to: "/books?category=academic" },
      { label: "General books", to: "/books?category=general" },
      { label: "Bundle deals", to: "/bundles" },
      { label: "Sell a book", to: "/sell" }
    ]
  },
  {
    title: "Study hub",
    links: [
      { label: "PDF notes", to: "/notes" },
      { label: "Previous year papers", to: "/notes?type=pyq" },
      { label: "Lab manuals", to: "/notes?type=lab" },
      { label: "Syllabus", to: "/notes?type=syllabus" }
    ]
  }
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-ink-100">
      <div className="kx-shell grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-coral-500 font-display text-[15px] text-white">
              K
            </span>
            <span className="font-display text-[17px] tracking-tight text-ink-900">KitaabExchange</span>
          </Link>
          <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-ink-500">
            A zero commission exchange for second hand books, novels and free study notes, built for college students
            in Surat. Books stay in circulation instead of going to raddi.
          </p>
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <h4 className="kx-eyebrow">{column.title}</h4>
            <ul className="mt-4 space-y-2.5 text-[12.5px] text-ink-600">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link className="transition hover:text-ink-900" to={link.to}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h4 className="kx-eyebrow">Pilot campus</h4>
          <ul className="mt-4 space-y-2.5 text-[12.5px] text-ink-600">
            <li className="flex items-start gap-2">
              <MapPin size={13} className="mt-0.5 shrink-0 text-ink-300" strokeWidth={1.7} />
              Vivekanand College, BCA
              <br />
              Surat, Gujarat
            </li>
            <li className="flex items-center gap-2">
              <Mail size={13} className="shrink-0 text-ink-300" strokeWidth={1.7} />
              hello@kitaabexchange.in
            </li>
            <li className="flex items-center gap-2">
              <Instagram size={13} className="shrink-0 text-ink-300" strokeWidth={1.7} />
              @kitaabexchange
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-100">
        <div className="kx-shell flex flex-col items-center justify-between gap-2 py-5 text-[10.5px] uppercase tracking-[0.12em] text-ink-400 sm:flex-row">
          <p>KitaabExchange · student project · VNSGU Surat</p>
          <p>Zero commission · Made for BCA and degree students</p>
        </div>
      </div>
    </footer>
  );
}
