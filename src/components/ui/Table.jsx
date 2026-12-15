function Table({
  children,
  className = "",
  ...props
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table
        {...props}
        className={`
          w-full border-collapse
          text-left text-body
          ${className}
        `}
      >
        {children}
      </table>
    </div>
  );
}

function TableHead({
  children,
  className = "",
  ...props
}) {
  return (
    <thead
      {...props}
      className={`
        border-b border-border
        bg-surface-secondary
        ${className}
      `}
    >
      {children}
    </thead>
  );
}

function TableBody({
  children,
  className = "",
  ...props
}) {
  return (
    <tbody
      {...props}
      className={`
        divide-y divide-border
        ${className}
      `}
    >
      {children}
    </tbody>
  );
}

function TableRow({
  children,
  className = "",
  ...props
}) {
  return (
    <tr
      {...props}
      className={`
        transition-colors
        hover:bg-surface-secondary/50
        ${className}
      `}
    >
      {children}
    </tr>
  );
}

function TableHeader({
  children,
  className = "",
  scope = "col",
  ...props
}) {
  return (
    <th
      {...props}
      scope={scope}
      className={`
        whitespace-nowrap
        px-5 py-3
        text-label
        font-medium
        text-text-secondary
        ${className}
      `}
    >
      {children}
    </th>
  );
}

function TableCell({
  children,
  className = "",
  ...props
}) {
  return (
    <td
      {...props}
      className={`
        px-5 py-4
        align-middle
        text-text-primary
        ${className}
      `}
    >
      {children}
    </td>
  );
}

Table.Head = TableHead;
Table.Body = TableBody;
Table.Row = TableRow;
Table.Header = TableHeader;
Table.Cell = TableCell;

export default Table;