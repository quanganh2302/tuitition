import { useTranslations } from "next-intl";
import { Children, cloneElement, isValidElement } from "react";

// Dưới 1024px mỗi dòng thành 1 thẻ (CSS .card-table trong globals.css); nhãn từng ô = tiêu đề cột.
// Không ẩn cột bằng "hidden md:table-cell": thẻ phải có đủ thông tin.
const withLabels = (row: React.ReactNode, columns: { header: string; accessor: string }[]) =>
  isValidElement<{ children?: React.ReactNode }>(row)
    ? cloneElement(
        row,
        undefined,
        Children.map(row.props.children, (td, i) =>
          isValidElement(td) && columns[i] && columns[i].accessor !== "actions"
            ? cloneElement(td as React.ReactElement, { "data-label": columns[i].header })
            : td
        )
      )
    : row;

const Table = ({
  columns,
  renderRow,
  data,
}: {
  columns: { header: string; accessor: string; className?: string }[];
  renderRow: (item: any) => React.ReactNode;
  data: any[];
}) => {
  const t = useTranslations("Common");
  return (
    <table className="card-table w-full mt-4">
      <thead>
        <tr className="text-left text-gray-500 text-sm">
          {columns.map((col) => (
            <th key={col.accessor} className={col.className}>{col.header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.length ? (
          data.map((item) => withLabels(renderRow(item), columns))
        ) : (
          <tr>
            <td colSpan={columns.length} className="card-empty p-8 text-center text-sm text-gray-400">
              {t("empty_list")}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
};

export default Table;
