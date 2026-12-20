import type { TablePaginationConfig } from "antd";

interface CreateTablePaginationOptions {
  current?: number;
  pageSize?: number;
  total?: number;
  itemLabel?: string;
  className?: string;
  onChange?: (page: number, pageSize: number) => void;
}

export function createTablePagination({
  current,
  pageSize = 10,
  total,
  itemLabel = "mục",
  className,
  onChange,
}: CreateTablePaginationOptions = {}): TablePaginationConfig {
  return {
    ...(current !== undefined ? { current } : {}),
    pageSize,
    ...(total !== undefined ? { total } : {}),
    size: "small",
    showSizeChanger: true,
    pageSizeOptions: ["10", "20", "50", "100"],
    showTotal: (t) => `Tổng ${t} ${itemLabel}`,
    ...(className ? { className } : {}),
    ...(onChange ? { onChange } : {}),
  };
}
