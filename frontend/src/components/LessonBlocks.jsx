// Lesson content blocks (the same format as the module handouts):
// ["h", text] ["p", text] ["bullet", text] ["term", label, text]
// ["note", text] ["table", { widths, labels, rows }]
function LessonBlocks({ blocks }) {
  const groups = [];
  for (const block of blocks) {
    if (block[0] === "bullet" && groups.at(-1)?.[0] === "bullets") groups.at(-1)[1].push(block[1]);
    else groups.push(block[0] === "bullet" ? ["bullets", [block[1]]] : block);
  }

  return groups.map(([type, ...args], index) => {
    const key = `${index}-${type}`;
    if (type === "h") {
      return <h4 key={key} className="border-b border-stone-200 pb-1.5 pt-3 text-base font-semibold text-school-red">{args[0]}</h4>;
    }
    if (type === "p") return <p key={key} className="text-sm leading-6 text-stone-700">{args[0]}</p>;
    if (type === "bullets") {
      return (
        <ul key={key} className="list-disc space-y-1 pl-6 text-sm leading-6 text-stone-700 marker:text-school-red">
          {args[0].map((item) => <li key={item}>{item}</li>)}
        </ul>
      );
    }
    if (type === "term") {
      return (
        <div key={key} className="text-sm leading-6">
          <p className="font-semibold text-stone-900">{args[0]}</p>
          <p className="pl-4 text-stone-700">{args[1]}</p>
        </div>
      );
    }
    if (type === "note") {
      return (
        <div key={key} className="rounded-xl border-l-4 border-school-red bg-amber-50 px-4 py-3 text-sm leading-6">
          <p className="font-semibold text-school-red">Remember</p>
          <p className="text-stone-700">{args[0]}</p>
        </div>
      );
    }
    if (type === "table") {
      const { rows, labels } = args[0];
      return (
        <div key={key} className="overflow-x-auto rounded-xl border border-stone-200">
          <table className="w-full min-w-md text-left text-sm">
            <thead className="bg-stone-100">
              <tr>
                {rows[0].map((cell, column) => <th key={`${column}-${cell}`} className="px-3 py-2 font-semibold text-stone-800">{cell}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.slice(1).map((row, rowIndex) => (
                <tr key={`${rowIndex}-${row[0]}`}>
                  {row.map((cell, column) => (
                    <td key={`${column}-${cell}`} className={`px-3 py-2 align-top ${labels && column === 0 ? "font-semibold text-stone-800" : "text-stone-700"}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return null;
  });
}

export default LessonBlocks;
