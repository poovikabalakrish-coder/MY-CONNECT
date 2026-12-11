import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDownUp, ChevronLeft, ChevronRight, Search, Inbox, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { initials } from "./model";
export function Combo({
  value,
  onChange,
  options,
  label,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  options: (string | { value: string; label: string })[];
  label: string;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => {
          const item = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
export function Status({ status }: { status: string }) {
  const kind = ["Active", "Converted", "Answered", "Completed", "Interested"].includes(status)
    ? "success"
    : ["Follow-up", "Follow-up Required", "Pending", "In progress"].includes(status)
      ? "warning"
      : ["Missed", "Not interested", "Inactive", "Not Interested"].includes(status)
        ? "danger"
        : "";
  return <span className={`status-badge ${kind}`}>{status}</span>;
}
export function Avatar({
  name,
  src,
  index = 0,
  size = "md",
  active = false,
  className = "",
}: {
  name: string;
  src?: string | undefined;
  index?: number;
  size?: "sm" | "md" | "lg" | "xl";
  active?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  const tone = ["", "green", "violet", "amber"][index % 4] ?? "";
  const sizeClass = size === "md" ? "" : `avatar-${size}`;
  const showImage = Boolean(src) && !failed;
  return (
    <span
      className={`avatar ${tone} ${sizeClass} ${active ? "avatar-active" : ""} ${className}`.trim()}
    >
      {showImage ? (
        <img src={src} alt={name} className="avatar-img" onError={() => setFailed(true)} />
      ) : (
        initials(name)
      )}
      {active && <span className="avatar-pulse-dot" aria-hidden="true" />}
    </span>
  );
}
export function Person({
  name,
  subtitle,
  index = 0,
  avatar,
  active = false,
}: {
  name: string;
  subtitle?: string;
  index?: number;
  avatar?: string | undefined;
  active?: boolean;
}) {
  return (
    <div className="person-cell">
      <Avatar name={name} src={avatar} index={index} active={active} />
      <div>
        <strong>{name}</strong>
        {subtitle && <small>{subtitle}</small>}
      </div>
    </div>
  );
}
export function AnimatedMetric({ value }: { value: string | number }) {
  const text = String(value);
  const [display, setDisplay] = useState(text);
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced || typeof requestAnimationFrame === "undefined") {
      setDisplay(text);
      return;
    }
    const isDuration = /^\d{2}:\d{2}$/.test(text);
    const numeric = isDuration
      ? Number(text.slice(0, 2)) * 60 + Number(text.slice(3, 5))
      : Number(text.replace(/,/g, ""));
    if (!Number.isFinite(numeric) || !/^[\d,]+$/.test(text.replace(":", ""))) {
      setDisplay(text);
      return;
    }
    const durationMs = 520;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(numeric * eased);
      if (isDuration) {
        const mins = Math.floor(current / 60)
          .toString()
          .padStart(2, "0");
        const secs = (current % 60).toString().padStart(2, "0");
        setDisplay(`${mins}:${secs}`);
      } else {
        setDisplay(current.toLocaleString());
      }
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text]);
  return <span>{display}</span>;
}
export function Empty({
  title = "No records found",
  description = "Try adjusting your search or filters.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty-state">
      <Inbox size={30} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading-state">
      <LoaderCircle size={20} className="spin" />
      Loading workspace…
    </div>
  );
}
export interface Column<T> {
  key: string;
  label: string;
  render: (row: T, index: number) => ReactNode;
  sort?: (row: T) => string | number;
}
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  searchText,
  filterKey,
  filterOptions = [],
  actions,
  initialSearch = "",
}: {
  rows: T[];
  columns: Column<T>[];
  searchText: (row: T) => string;
  filterKey?: (row: T) => string;
  filterOptions?: string[];
  actions?: ReactNode;
  initialSearch?: string;
}) {
  const [query, setQuery] = useState(initialSearch);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: string; descending: boolean } | null>(null);
  const filtered = useMemo(() => {
    const list = rows.filter(
      (r) =>
        searchText(r).toLowerCase().includes(query.toLowerCase()) &&
        (filter === "all" || filterKey?.(r) === filter),
    );
    const column = columns.find((c) => c.key === sort?.key);
    if (column?.sort && sort) {
      const getter = column.sort;
      list.sort(
        (a, b) =>
          String(getter(a)).localeCompare(String(getter(b)), undefined, { numeric: true }) *
          (sort.descending ? -1 : 1),
      );
    }
    return list;
  }, [rows, query, filter, sort, columns, filterKey, searchText]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / 7));
  const current = Math.min(page, totalPages);
  const visible = filtered.slice((current - 1) * 7, current * 7);
  return (
    <div className="panel">
      <div className="table-toolbar">
        <div className="table-search">
          <Search />
          <Input
            aria-label="Search records"
            placeholder="Search by name, phone, or email…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="table-filters">
          {filterKey && (
            <Combo
              label="Filter status"
              value={filter}
              onChange={(v) => {
                setFilter(v);
                setPage(1);
              }}
              options={[{ value: "all", label: "All statuses" }, ...filterOptions]}
              className="w-36 text-xs"
            />
          )}
          {actions}
        </div>
      </div>
      {visible.length === 0 ? (
        <Empty />
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key}>
                    {c.sort ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 text-[10px] font-normal uppercase"
                        onClick={() =>
                          setSort({
                            key: c.key,
                            descending: sort?.key === c.key ? !sort.descending : false,
                          })
                        }
                      >
                        {c.label}
                        <ArrowDownUp className="size-3" />
                      </Button>
                    ) : (
                      c.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row, i) => (
                <tr key={row.id}>
                  {columns.map((c) => (
                    <td key={c.key}>{c.render(row, i)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="table-pagination">
        <span>
          Showing {filtered.length ? (current - 1) * 7 + 1 : 0}–
          {Math.min(current * 7, filtered.length)} of {filtered.length} records
        </span>
        <div className="pagination-controls">
          <Button
            variant="outline"
            size="icon"
            className="size-7"
            disabled={current === 1}
            aria-label="Previous page"
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft />
          </Button>
          <span className="px-2">
            {current} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-7"
            disabled={current === totalPages}
            aria-label="Next page"
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  const headers = Object.keys(rows[0] ?? {});
  const escape = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
