import { ChevronRight, Scale, ShieldCheck, UsersRound } from "lucide-react";

const legalLinks = [
  ["Privacy Notice", "How personal and academic information is handled.", ShieldCheck],
  ["Terms of Use", "Rules for responsible and authorized portal use.", Scale],
  ["Community Guidelines", "Standards for Peer Learning and Messages.", UsersRound],
];

function LegalLinks({ onNavigate }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
          Policies and guidelines
        </p>
        <h2 className="mt-1 text-xl font-semibold text-stone-900">
          Privacy, terms, and community rules
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          Review the information that applies when using TraiSki.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-px bg-stone-100 md:grid-cols-3">
        {legalLinks.map(([title, description, Icon]) => (
          <button
            key={title}
            type="button"
            onClick={() => onNavigate(title)}
            className="group flex items-start gap-3 bg-white p-5 text-left hover:bg-amber-50"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-stone-900">{title}</span>
              <span className="mt-1 block text-xs leading-5 text-stone-500">
                {description}
              </span>
            </span>
            <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-stone-300 group-hover:text-school-red" />
          </button>
        ))}
      </div>
    </section>
  );
}

export default LegalLinks;
