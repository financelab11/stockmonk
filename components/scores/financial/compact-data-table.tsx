export function CompactDataTable({
  columns,
  rows,
  caption,
}: {
  columns: Array<{ label: string; align?: "left" | "right" }>;
  rows: Array<Array<string | number>>;
  caption?: string;
}) {
  return (
    <table className="w-full min-w-[480px] border-collapse text-left text-[11.5px]">
      {caption && (
        <caption className="pb-1.5 text-left text-[10.5px] text-muted">
          {caption}
        </caption>
      )}
      <thead className="bg-paper-deep text-[10px] uppercase tracking-[0.04em] text-muted">
        <tr>
          {columns.map((column) => (
            <th
              key={column.label}
              scope="col"
              className={`px-2.5 py-2 font-semibold ${
                column.align === "right" ? "text-right" : ""
              }`}
            >
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((row, index) => (
          <tr key={index}>
            {row.map((cell, cellIndex) => {
              const align = columns[cellIndex]?.align;
              return (
                <td
                  key={cellIndex}
                  className={`px-2.5 py-2 ${align === "right" ? "tabular text-right" : ""} ${
                    cellIndex === 0 ? "font-medium text-ink" : "text-ink-soft"
                  }`}
                >
                  {cell}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
