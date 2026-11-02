import { BookMarked } from "lucide-react";

// The sources of a module's learning materials, as its teacher listed them
// (one per line). A line that is a web address opens in a new tab.
export default function ModuleReferences({ references, className = "" }) {
  if (!references?.length) return null;
  return (
    <section className={`rounded-xl border border-stone-200 bg-white p-4 ${className}`}>
      <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
        <BookMarked className="h-4 w-4 text-school-red" />
        References
      </h3>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-stone-700">
        {references.map((reference, index) => (
          <li key={index} className="break-words">
            {/^https?:\/\/\S+$/.test(reference) ? (
              <a href={reference} target="_blank" rel="noopener noreferrer" className="text-school-red underline">
                {reference}
              </a>
            ) : (
              reference
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
