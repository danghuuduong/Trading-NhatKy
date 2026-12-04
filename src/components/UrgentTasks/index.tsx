"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Table,
  Button,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  Popconfirm,
  App,
  Card,
  Space,
  Tooltip,
  Badge,
} from "antd";
import type { TableProps } from "antd";
import {
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  CheckCircleFilled,
  FireOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
  SearchOutlined,
  ExclamationCircleOutlined,
  CheckOutlined,
  SyncOutlined,
  HolderOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import VividFireIcon from "./VividFireIcon";
import {
  UrgentTask,
  PriorityLevel,
  TaskStatus,
  PRIORITY_CONFIG,
  STATUS_CONFIG,
} from "./types";
import RichTextEditor from "../TradingJournal/RichTextEditor";

interface TaskNoteCellProps {
  record: UrgentTask;
  onSave: (id: string, note: string) => Promise<void>;
}

function TaskNoteCell({ record, onSave }: TaskNoteCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempNote, setTempNote] = useState(record.note || "");

  useEffect(() => {
    setTempNote(record.note || "");
  }, [record.note]);

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(false);
    if (tempNote !== record.note) {
      await onSave(record.id, tempNote);
    }
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTempNote(record.note || "");
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div
        className="relative border border-cyan-400 p-2 rounded-xl bg-white shadow-lg z-50 flex flex-col gap-2"
        style={{ minWidth: "280px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <RichTextEditor
          value={tempNote}
          onChange={setTempNote}
          placeholder="Nhập ghi chú chi tiết hoặc lưu ý cho công việc này..."
          autoFocus
          minHeight="90px"
        />
        <div className="flex justify-end gap-1.5 mt-2">
          <Button size="small" onClick={handleCancel} className="rounded-lg">
            Hủy
          </Button>
          <Button
            size="small"
            type="primary"
            onClick={handleSave}
            className="bg-cyan-400 hover:bg-cyan-500 border-none text-gray-900 font-semibold rounded-lg"
          >
            Lưu
          </Button>
        </div>
      </div>
    );
  }

  const isCompleted = record.status === "COMPLETED";

  return (
    <div
      className={`cursor-pointer hover:bg-cyan-50/50 p-2 rounded-xl border border-transparent hover:border-cyan-200 transition-all duration-200 group relative min-h-[40px] min-w-[150px] ${isCompleted ? "opacity-60" : ""
        }`}
      onClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
    >
      {record.note ? (
        <div className="ql-snow">
          <div
            className={`ql-editor note-content !p-0 !h-auto !min-h-0 !overflow-visible text-[14px] text-gray-800 break-words ${isCompleted ? "line-through" : ""}`}
            dangerouslySetInnerHTML={{ __html: record.note }}
          />
        </div>
      ) : (
        <span className="text-gray-300 italic text-xs">Nhấp để thêm ghi chú...</span>
      )}
      <EditOutlined className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 text-cyan-500 transition-opacity" />
    </div>
  );
}

const compareTasks = (a: UrgentTask, b: UrgentTask) => {
  // Công việc hoàn thành luôn xuống cuối
  const completedA = a.status === "COMPLETED";
  const completedB = b.status === "COMPLETED";

  if (completedA !== completedB) {
    return completedA ? 1 : -1;
  }

  // Ưu tiên thứ tự đã kéo thả
  const hasOrderA = typeof a.order === "number";
  const hasOrderB = typeof b.order === "number";
  if (hasOrderA && hasOrderB && a.order !== b.order) {
    return a.order! - b.order!;
  }
  if (hasOrderA !== hasOrderB) {
    return hasOrderA ? -1 : 1;
  }

  // Việc mới tạo luôn lên đầu trong cùng nhóm
  const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  if (timeA !== timeB) {
    return timeB - timeA;
  }
  return b.id.localeCompare(a.id);
};

export default function UrgentTasks() {
  const { message } = App.useApp();
  const [tasks, setTasks] = useState<UrgentTask[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // Filters & Search
  const [searchText, setSearchText] = useState<string>("");
  const [filterPriority, setFilterPriority] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  // Modal create / edit
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingTask, setEditingTask] = useState<UrgentTask | null>(null);
  const [form] = Form.useForm();

  // State kéo thả sắp xếp công việc (Pointer Events)
  const [dragTaskState, setDragTaskState] = useState<{
    task: UrgentTask;
    fromIndex: number;
    overIndex: number;
  } | null>(null);
  const [dragCursor, setDragCursor] = useState<{ x: number; y: number } | null>(null);
  const dragTaskStateRef = useRef(dragTaskState);
  dragTaskStateRef.current = dragTaskState;
  const isDraggingTask = Boolean(dragTaskState);

  // Fetch tasks
  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tasks");
      if (!res.ok) throw new Error("Không thể tải danh sách công việc");
      const data = await res.json();
      setTasks(data);
    } catch (error: any) {
      message.error("Lỗi: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // Sync form values when modal opens
  useEffect(() => {
    if (isModalOpen) {
      if (editingTask) {
        form.setFieldsValue({
          title: editingTask.title,
          dueTime: editingTask.dueTime ? dayjs(editingTask.dueTime) : dayjs(),
          priority: editingTask.priority,
          status: editingTask.status,
          note: editingTask.note || "",
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          dueTime: dayjs().add(1, "hour"),
          priority: "LOW",
          status: "PENDING",
          note: "",
        });
      }
    }
  }, [isModalOpen, editingTask, form]);

  // Open modal create
  const handleCreateClick = () => {
    setEditingTask(null);
    setIsModalOpen(true);
  };

  // Open modal edit
  const handleEditClick = (task: UrgentTask) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  // Delete single task
  const handleDeleteSingle = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Xóa không thành công");
      message.success("Đã xóa công việc");
      setSelectedRowKeys((prev) => prev.filter((key) => key !== id));
      fetchTasks();
    } catch (error: any) {
      message.error("Lỗi khi xóa: " + error.message);
    }
  };

  // Delete selected tasks (bulk delete)
  const handleDeleteBatch = async () => {
    if (selectedRowKeys.length === 0) return;
    try {
      const res = await fetch("/api/tasks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedRowKeys }),
      });
      if (!res.ok) throw new Error("Xóa hàng loạt không thành công");
      const data = await res.json();
      message.success(`Đã xóa thành công ${data.count ?? selectedRowKeys.length} công việc!`);
      setSelectedRowKeys([]);
      fetchTasks();
    } catch (error: any) {
      message.error("Lỗi khi xóa: " + error.message);
    }
  };

  // Quick toggle priority directly from table
  const handleQuickPriorityChange = async (task: UrgentTask, newPriority: PriorityLevel) => {
    try {
      const res = await fetch(`/api/tasks?id=${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priority: newPriority }),
      });
      if (!res.ok) throw new Error("Cập nhật mức độ ưu tiên thất bại");
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, priority: newPriority } : t))
      );
      message.success("Đã cập nhật mức độ ưu tiên");
    } catch (error: any) {
      message.error("Lỗi: " + error.message);
    }
  };

  // Quick toggle status directly from table
  const handleQuickStatusChange = async (task: UrgentTask, newStatus: TaskStatus) => {
    try {
      const res = await fetch(`/api/tasks?id=${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Cập nhật trạng thái thất bại");
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t))
      );
      message.success("Đã cập nhật trạng thái");
    } catch (error: any) {
      message.error("Lỗi: " + error.message);
    }
  };

  // Quick update note directly from table
  const handleUpdateNote = async (id: string, note: string) => {
    try {
      const res = await fetch(`/api/tasks?id=${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      if (res.ok) {
        message.success("Cập nhật ghi chú thành công!");
        setTasks((prev) =>
          prev.map((t) => (t.id === id ? { ...t, note } : t))
        );
      } else {
        message.error("Lỗi máy chủ khi cập nhật ghi chú!");
      }
    } catch (e: any) {
      console.error(e);
      message.error("Lỗi kết nối khi cập nhật ghi chú!");
    }
  };

  // Submit modal form
  const handleModalSubmit = async (values: any) => {
    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const payload = {
        title: values.title,
        dueTime: values.dueTime
          ? values.dueTime.toISOString()
          : new Date().toISOString(),
        priority: values.priority,
        status: values.status,
        note: values.note ? values.note.trim() : "",
      };

      if (editingTask) {
        const res = await fetch(`/api/tasks?id=${editingTask.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error("Cập nhật công việc thất bại");
        message.success("Cập nhật công việc thành công");
      } else {
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error("Tạo công việc thất bại");
        message.success("Tạo công việc mới thành công");
      }

      setIsModalOpen(false);
      fetchTasks();
    } catch (error: any) {
      message.error("Lỗi: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sort all tasks first, then filter
  const sortedTasks = useMemo(() => [...tasks].sort(compareTasks), [tasks]);
  const sortedTasksRef = useRef(sortedTasks);
  sortedTasksRef.current = sortedTasks;

  const sortedAndFilteredTasks = useMemo(() => {
    return sortedTasks.filter((task) => {
      const matchSearch =
        !searchText ||
        task.title.toLowerCase().includes(searchText.toLowerCase()) ||
        (task.note && task.note.toLowerCase().includes(searchText.toLowerCase()));
      const matchPriority =
        filterPriority === "ALL" || task.priority === filterPriority;
      const matchStatus =
        filterStatus === "ALL" || task.status === filterStatus;
      return matchSearch && matchPriority && matchStatus;
    });
  }, [sortedTasks, searchText, filterPriority, filterStatus]);

  const sortedAndFilteredTasksRef = useRef(sortedAndFilteredTasks);
  sortedAndFilteredTasksRef.current = sortedAndFilteredTasks;

  const taskIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    sortedAndFilteredTasks.forEach((t, idx) => map.set(t.id, idx));
    return map;
  }, [sortedAndFilteredTasks]);

  // Đổi vị trí công việc và lưu lên DB
  const handleReorderTasks = async (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const filtered = sortedAndFilteredTasksRef.current;
    const movedFiltered = [...filtered];
    const [moved] = movedFiltered.splice(fromIndex, 1);
    if (!moved) return;
    movedFiltered.splice(toIndex, 0, moved);

    // Ghép lại vào danh sách tổng theo đúng các vị trí cũ (hỗ trợ cả khi đang lọc)
    const visibleIds = new Set(filtered.map((t) => t.id));
    let filteredCursor = 0;
    const reorderedAll = sortedTasksRef.current.map((t) =>
      visibleIds.has(t.id) ? movedFiltered[filteredCursor++] : t
    );

    const ordersPayload = reorderedAll.map((t, idx) => ({
      id: t.id,
      order: idx,
    }));
    const orderMap = new Map(ordersPayload.map((o) => [o.id, o.order]));

    // Cập nhật UI ngay lập tức (optimistic update)
    setTasks((prev) =>
      prev.map((t) => ({
        ...t,
        order: orderMap.get(t.id) ?? t.order,
      }))
    );

    try {
      const res = await fetch("/api/tasks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orders: ordersPayload }),
      });
      if (!res.ok) throw new Error("Không thể cập nhật vị trí công việc");
      message.success("Đã cập nhật vị trí công việc");
    } catch (error: any) {
      message.error(error.message || "Lỗi cập nhật vị trí");
      fetchTasks();
    }
  };

  // Lắng nghe pointermove / pointerup toàn cục khi đang kéo thả công việc
  useEffect(() => {
    if (!isDraggingTask) return;

    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "grabbing";

    const handlePointerMove = (e: PointerEvent) => {
      setDragCursor({ x: e.clientX, y: e.clientY });
      const current = dragTaskStateRef.current;
      if (!current) return;

      const rowEl = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("[data-task-row]") as HTMLElement | null;
      if (!rowEl) return;

      const rowIdx = Number(rowEl.getAttribute("data-task-row"));
      const targetTask = sortedAndFilteredTasksRef.current[rowIdx];

      if (
        targetTask &&
        (targetTask.status === "COMPLETED") === (current.task.status === "COMPLETED") &&
        Number.isInteger(rowIdx) &&
        rowIdx >= 0 &&
        rowIdx !== current.overIndex
      ) {
        setDragTaskState((prev) => (prev ? { ...prev, overIndex: rowIdx } : null));
      }
    };

    const handlePointerUp = () => {
      const current = dragTaskStateRef.current;
      if (current && current.overIndex !== current.fromIndex) {
        handleReorderTasks(current.fromIndex, current.overIndex);
      }
      setDragTaskState(null);
      setDragCursor(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDraggingTask]);

  // Statistics
  const stats = useMemo(() => {
    const total = tasks.length;
    const urgent = tasks.filter((t) => t.priority === "URGENT" && t.status !== "COMPLETED").length;
    const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS").length;
    const completed = tasks.filter((t) => t.status === "COMPLETED").length;
    return { total, urgent, inProgress, completed };
  }, [tasks]);

  // Table row selection
  const rowSelection: TableProps<UrgentTask>["rowSelection"] = {
    columnWidth: 26,
    selectedRowKeys,
    onChange: (keys) => {
      setSelectedRowKeys(keys);
    },
  };

  // Table columns
  const columns: TableProps<UrgentTask>["columns"] = [
    {
      title: "",
      key: "drag",
      width: 24,
      align: "center",
      onHeaderCell: () => ({ style: { paddingLeft: 0, paddingRight: 2 } }),
      onCell: () => ({ style: { paddingLeft: 0, paddingRight: 2 } }),
      render: (_: any, record: UrgentTask) => {
        const index = taskIndexMap.get(record.id) ?? -1;
        const isActiveHandle = dragTaskState?.fromIndex === index;
        return (
          <span
            onPointerDown={(e) => {
              if (e.button !== 0 || index < 0) return;
              e.preventDefault();
              e.stopPropagation();
              setDragCursor({ x: e.clientX, y: e.clientY });
              setDragTaskState({
                task: record,
                fromIndex: index,
                overIndex: index,
              });
            }}
            onClick={(e) => e.stopPropagation()}
            className={`inline-flex items-center justify-center touch-none cursor-grab active:cursor-grabbing w-6 h-6 rounded-md transition-colors ${isActiveHandle
              ? "bg-graay-100 text-rose-600"
              : "text-slate-300 hover:text-gray-500 hover:bg-gray-200"
              }`}
            title="Kéo để đổi vị trí"
          >
            <HolderOutlined className="text-xs" />
          </span>
        );
      },
    },
    {
      title: "1. Tiêu đề công việc",
      dataIndex: "title",
      key: "title",
      width: 220,
      onHeaderCell: () => ({ style: { paddingLeft: 4 } }),
      onCell: () => ({ style: { paddingLeft: 4 } }),
      render: (text: string, record: UrgentTask) => {
        const isCompleted = record.status === "COMPLETED";
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`truncate block font-semibold text-sm ${isCompleted
                ? "line-through text-gray-400 font-normal italic"
                : "text-gray-800"
                }`}
              title={text}
            >
              {text}
            </span>
          </div>
        );
      },
    },

    // {
    //   title: "2. Thời gian",
    //   dataIndex: "dueTime",
    //   key: "dueTime",
    //   width: 200,
    //   render: (dueTime: string, record: UrgentTask) => {
    //     const dateObj = dayjs(dueTime);
    //     const isCompleted = record.status === "COMPLETED";
    //     const isOverdue = !isCompleted && dateObj.isBefore(dayjs());

    //     return (
    //       <div
    //         className={`flex items-center gap-2 text-xs ${isCompleted
    //           ? "line-through text-gray-400"
    //           : isOverdue
    //             ? "text-rose-600 font-bold"
    //             : "text-gray-600 font-medium"
    //           }`}
    //       >
    //         <ClockCircleOutlined
    //           className={isOverdue && !isCompleted ? "text-rose-500 animate-bounce" : "text-gray-400"}
    //         />
    //         <span>{dateObj.format("DD/MM/YYYY HH:mm")}</span>

    //       </div>
    //     );
    //   },
    // },

    {
      title: "3. Mức độ ưu tiên",
      dataIndex: "priority",
      key: "priority",
      width: 150,
      render: (priority: PriorityLevel, record: UrgentTask) => {
        const selectBorderClass =
          priority === "URGENT"
            ? "[&_.ant-select-selector]:!bg-gradient-to-r [&_.ant-select-selector]:!from-rose-50/90 [&_.ant-select-selector]:!via-orange-50/80 [&_.ant-select-selector]:!to-rose-50/90 [&_.ant-select-selector]:!border-rose-400 [&_.ant-select-selector]:!rounded-lg animate-fire-glow-pulse [&_.ant-select-selector]:!overflow-visible [&_.ant-select-selection-item]:!overflow-visible"
            : priority === "HIGH"
              ? "[&_.ant-select-selector]:!bg-amber-50/70 [&_.ant-select-selector]:!border-amber-300 [&_.ant-select-selector]:!rounded-lg shadow-sm shadow-amber-100"
              : priority === "MEDIUM"
                ? "[&_.ant-select-selector]:!bg-yellow-50/70 [&_.ant-select-selector]:!border-yellow-300 [&_.ant-select-selector]:!rounded-lg"
                : "[&_.ant-select-selector]:!bg-gray-100/70 [&_.ant-select-selector]:!border-gray-200 [&_.ant-select-selector]:!rounded-lg";

        return (
          <div onClick={(e) => e.stopPropagation()} className="w-full">
            <Select
              value={priority}
              onChange={(newVal) => handleQuickPriorityChange(record, newVal)}
              className={`w-[130px] text-[12px] font-bold ${selectBorderClass}`}
              popupMatchSelectWidth={false}
              classNames={{ popup: { root: "rounded-lg shadow-xl p-1" } }}
              styles={{ popup: { root: { fontSize: 12 } } }}
              options={[
                {
                  value: "URGENT",
                  label: (
                    <div className="flex items-center gap-1.5 py-0.5 font-black text-rose-600 text-xs">
                      <span className="scale-90 origin-center absolute"><VividFireIcon /></span>
                      <span className="ml-6 bg-gradient-to-r from-red-600 via-rose-600 to-orange-600 bg-clip-text text-transparent font-black tracking-wide">
                        Khẩn cấp
                      </span>
                    </div>
                  ),
                },
                {
                  value: "HIGH",
                  label: (
                    <div className="flex items-center gap-1.5 py-0.5 font-bold text-amber-600 text-xs">
                      <span className="text-amber-500 text-sm leading-none shrink-0">⚡</span>
                      <span>Cao</span>
                    </div>
                  ),
                },
                {
                  value: "MEDIUM",
                  label: (
                    <div className="flex items-center gap-1.5 py-0.5 font-bold text-yellow-600 text-xs">
                      <span className="text-yellow-500 text-sm leading-none shrink-0">⭐</span>
                      <span>Trung bình</span>
                    </div>
                  ),
                },
                {
                  value: "LOW",
                  label: (
                    <div className="flex items-center gap-1.5 py-0.5 font-bold text-gray-500 text-xs">
                      <span className="text-emerald-500 text-sm leading-none shrink-0">🌱</span>
                      <span>Thấp</span>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        );
      },
    },
    {
      title: "4. Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 140,
      render: (status: TaskStatus, record: UrgentTask) => {
        const selectBorderClass =
          status === "IN_PROGRESS"
            ? "[&_.ant-select-selector]:!bg-amber-50/70 [&_.ant-select-selector]:!border-amber-300 [&_.ant-select-selector]:!rounded-lg shadow-sm shadow-amber-100"
            : status === "COMPLETED"
              ? "[&_.ant-select-selector]:!bg-emerald-50/60 [&_.ant-select-selector]:!border-emerald-200 [&_.ant-select-selector]:!rounded-lg"
              : "[&_.ant-select-selector]:!bg-gray-100/70 [&_.ant-select-selector]:!border-gray-200 [&_.ant-select-selector]:!rounded-lg";

        return (
          <div onClick={(e) => e.stopPropagation()} className="w-full">
            <Select
              value={status}
              onChange={(newVal) => handleQuickStatusChange(record, newVal)}
              className={`w-[120px] text-[11px] font-bold ${selectBorderClass}`}
              popupMatchSelectWidth={false}
              classNames={{ popup: { root: "rounded-lg shadow-xl p-1" } }}
              styles={{ popup: { root: { fontSize: 12 } } }}
              options={[
                {
                  value: "PENDING",
                  label: (
                    <div className="flex items-center gap-1.5 py-0.5 font-bold text-gray-500 text-xs">
                      <span>Chưa làm</span>
                    </div>
                  ),
                },
                {
                  value: "IN_PROGRESS",
                  label: (
                    <div className="flex items-center gap-1.5 py-0.5 font-bold text-amber-600 text-xs">
                      <span className="relative flex h-2.5 w-2.5 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
                      </span>
                      <span>Đang làm</span>
                    </div>
                  ),
                },
                {
                  value: "COMPLETED",
                  label: (
                    <div className="flex items-center gap-1.5 py-0.5 font-bold text-emerald-600 text-xs">
                      <CheckCircleFilled className="text-emerald-500 text-sm shrink-0" />
                      <span>Xong</span>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        );
      },
    },
    {
      title: "Ghi chú",
      key: "note",
      onHeaderCell: () => ({
        style: { textAlign: "center" },
      }),
      render: (_: any, record: UrgentTask) => (
        <TaskNoteCell record={record} onSave={handleUpdateNote} />
      ),
    },
    {
      title: "",
      key: "actions",
      width: 84,
      render: (_: any, record: UrgentTask) => (
        <Space size="small">
          <Tooltip title="Chỉnh sửa">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined className="text-cyan-600 hover:text-cyan-700" />}
              onClick={() => handleEditClick(record)}
              className="hover:bg-cyan-50 rounded-lg flex items-center justify-center h-8 w-8"
            />
          </Tooltip>
          <Tooltip title="Xóa công việc">
            <Popconfirm
              title="Xóa công việc này?"
              description="Hành động này không thể hoàn tác."
              onConfirm={() => handleDeleteSingle(record.id)}
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{
                danger: true,
                autoFocus: true,
              }}
            >
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined className="text-rose-500 hover:text-rose-600" />}
                className="hover:bg-rose-50 rounded-lg flex items-center justify-center h-8 w-8"
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6 bg-red">
      <Card
        className="rounded-2xl overflow-hidden"
        styles={{
          body: {
            padding: 0,
          },
        }}
        style={{
          background: "transparent",
        }}
      >
        {/* Header & Page Title */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
          {/* Hàng 1: Tiêu đề + nút thêm */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center shadow-md shadow-rose-200 text-white text-lg">
                <VividFireIcon size="md" />
              </div>
              <div>
                <h1 className="text-xl font-black text-gray-800 tracking-tight m-0">
                  Công việc
                </h1>
                <p className="text-xs text-gray-500 font-medium m-0 mt-0.5">
                  Quản lý công việc, theo dõi tiến độ
                </p>
              </div>
            </div>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleCreateClick}
              className="h-11 px-6 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 border-none text-white font-bold shadow-md shadow-rose-200 flex items-center gap-2"
            >
              Thêm việc mới
            </Button>
          </div>

          {/* Hàng 2: Thống kê */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-1 pt-6 border-t border-gray-100">
            <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                  Tổng công việc
                </span>
                <span className="text-2xl font-black text-gray-800 mt-1 block">
                  {stats.total}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-500 text-base">
                <CalendarOutlined />
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-rose-500 uppercase tracking-wider block">
                  Khẩn cấp
                </span>
                <span className="text-2xl font-black text-rose-600 mt-1 block">
                  {stats.urgent}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-50 to-orange-50 border border-rose-100 flex items-center justify-center shadow-sm">
                <VividFireIcon size="md" />
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">
                  Đang làm
                </span>
                <span className="text-2xl font-black text-amber-600 mt-1 block">
                  {stats.inProgress}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500 text-base">
                <SyncOutlined spin={stats.inProgress > 0} />
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
                  Đã hoàn thành
                </span>
                <span className="text-2xl font-black text-emerald-600 mt-1 block">
                  {stats.completed}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500 text-base">
                <CheckCircleFilled className="text-emerald-500 text-sm shrink-0" />
              </div>
            </div>
          </div>
        </div>

        {/* Filter + Table: Chung 1 Card */}
        <div className="bg-white rounded-2xl mt-4 border border-gray-100 shadow-sm overflow-hidden">
          {/* Filter Bar */}
          <div className="p-4 sm:px-5 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3.5 border-b border-gray-100 bg-white">
            {/* Tìm kiếm bên trái */}
            <div className="w-full md:w-80 lg:w-96 shrink-0">
              <Input
                prefix={<SearchOutlined className="text-gray-400 text-sm mr-1.5" />}
                placeholder="Tìm kiếm công việc..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                allowClear
                style={{ height: 40 }}
                className="w-full !rounded-xl !border-gray-200 bg-gray-50/60 hover:bg-white focus:bg-white hover:!border-rose-400 focus:!border-rose-400 text-sm transition-all shadow-none"
              />
            </div>

            {/* Bộ lọc bên phải: linh hoạt mobile */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto justify-start md:justify-end">


              <Select
                value={filterStatus}
                onChange={setFilterStatus}
                style={{ height: 40 }}
                className="task-filter-select flex-1 sm:flex-none sm:w-44 h-10 shrink-0 min-w-[150px]"
                options={[
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "PENDING", label: "Chưa làm" },
                  { value: "IN_PROGRESS", label: "🟡 Đang làm" },
                  { value: "COMPLETED", label: "✅ Xong" },
                ]}
              />

              <Select
                value={filterPriority}
                onChange={setFilterPriority}
                style={{ height: 40 }}
                className="task-filter-select flex-1 sm:flex-none sm:w-40 h-10 shrink-0 min-w-[140px]"
                options={[
                  { value: "ALL", label: "Tất cả mức độ" },
                  {
                    value: "URGENT",
                    label: (
                      <div className="flex items-center gap-1.5 font-bold text-rose-600">
                        <VividFireIcon size="xs" />
                        <span>Khẩn cấp</span>
                      </div>
                    ),
                  },
                  { value: "HIGH", label: "⚡ Cao" },
                  { value: "MEDIUM", label: "⭐ Trung bình" },
                  { value: "LOW", label: "🌱 Thấp" },
                ]}
              />

              {/* Xóa hàng loạt */}
              {selectedRowKeys.length > 0 && (
                <div className="flex items-center gap-3 bg-rose-50/70 border border-rose-200 px-3.5 h-10 rounded-xl animate-fadeIn shrink-0">
                  <span className="text-xs font-bold text-rose-700 whitespace-nowrap">
                    Đã chọn <span className="underline">{selectedRowKeys.length}</span>
                  </span>

                  <Popconfirm
                    title={`Xóa tất cả ${selectedRowKeys.length} công việc đã chọn?`}
                    description="Các công việc này sẽ bị xóa hoàn toàn khỏi cơ sở dữ liệu."
                    onConfirm={handleDeleteBatch}
                    okText="Xóa tất cả"
                    cancelText="Hủy"
                    okButtonProps={{ danger: true }}
                  >
                    <Button
                      type="primary"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      className="rounded-lg font-bold shadow-sm"
                    >
                      Xóa
                    </Button>
                  </Popconfirm>
                </div>
              )}
            </div>
          </div>

          {/* Main Table */}
          <div className="p-2 overflow-x-auto">
            <Table<UrgentTask>
              className={
                isDraggingTask
                  ? "urgent-tasks-table tool-drag-table"
                  : "urgent-tasks-table"
              }
              rowKey="id"
              rowSelection={rowSelection}
              columns={columns}
              dataSource={sortedAndFilteredTasks}
              loading={loading}
              tableLayout="fixed"
              scroll={{ x: 860 }}
              pagination={{
                pageSize: 10,
                showTotal: (total) => `Tổng cộng ${total} công việc`,
                className: "pr-4",
              }}
              onRow={(record) => {
                const index = taskIndexMap.get(record.id) ?? -1;
                const isSource = dragTaskState?.fromIndex === index;
                const isTarget =
                  dragTaskState?.overIndex === index &&
                  dragTaskState?.fromIndex !== index;
                const dropClass = isTarget
                  ? dragTaskState!.fromIndex > index
                    ? "tool-drag-over-top"
                    : "tool-drag-over-bottom"
                  : "";

                return {
                  "data-task-row": String(index),
                  className:
                    [isSource ? "tool-drag-source" : "", dropClass]
                      .filter(Boolean)
                      .join(" ") || undefined,
                } as React.HTMLAttributes<HTMLElement>;
              }}
              rowClassName={(record) => {
                const index = taskIndexMap.get(record.id) ?? -1;
                const isDragHighlighted =
                  dragTaskState?.fromIndex === index ||
                  dragTaskState?.overIndex === index;
                if (isDragHighlighted) return "";

                return record.status === "COMPLETED"
                  ? "bg-gray-50/60 transition-all hover:bg-gray-100/50"
                  : record.priority === "URGENT"
                    ? "bg-gradient-to-r from-rose-50/40 via-orange-50/15 to-transparent transition-all hover:from-rose-50/60 font-medium"
                    : "transition-all hover:bg-rose-50/20";
              }}
            />
          </div>
        </div>

      </Card>

      {/* Create / Edit Modal */}

      <Modal
        title={
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gradient-to-r from-rose-500 to-amber-500" />
            <span className="text-sm font-bold text-gray-800">
              {editingTask ? "Cập nhật Công việc" : "Thêm Việc Cần Làm Gấp"}
            </span>
          </div>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnHidden
        width="min(520px, 95vw)"
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ priority: "LOW", status: "PENDING" }}
          onFinish={handleModalSubmit}
          className="pt-1 space-y-2"
        >
          {/* Tiêu đề */}
          <Form.Item
            name="title"
            label={<span className="font-bold text-gray-700 text-xs">1. Tiêu đề công việc</span>}
            rules={[{ required: true, message: "Vui lòng nhập tiêu đề công việc!" }]}
            className="!mb-2"
          >
            <Input
              placeholder="Ví dụ: Rút tiền trước 15h, Chốt lệnh Vàng trước tin CPI..."
              className="h-10 rounded-xl border-gray-200 hover:border-rose-400 focus:border-rose-400 focus:shadow-none text-sm"
            />
          </Form.Item>

          {/* Trạng thái & Ưu tiên */}
          <div className="grid grid-cols-2 gap-2">
            <Form.Item
              name="status"
              label={<span className="font-bold text-gray-700 text-xs">2. Trạng thái</span>}
              rules={[{ required: true, message: "Vui lòng chọn trạng thái!" }]}
              className="!mb-2"
            >
              <Select
                size="small"
                className="w-full h-10"
                options={[
                  {
                    value: "PENDING",
                    label: (
                      <div className="flex items-center gap-2 font-bold text-gray-500">
                        <span className="text-sm font-black">—</span>
                        <span>Chưa làm</span>
                      </div>
                    ),
                  },
                  {
                    value: "IN_PROGRESS",
                    label: (
                      <div className="flex items-center gap-2 font-bold text-amber-600">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                        </span>
                        <span>Đang làm</span>
                      </div>
                    ),
                  },
                  {
                    value: "COMPLETED",
                    label: (
                      <div className="flex items-center gap-2 font-bold text-emerald-600">
                        <CheckCircleFilled className="text-emerald-500" />
                        <span>Hoàn thành</span>
                      </div>
                    ),
                  },
                ]}
              />
            </Form.Item>

            <Form.Item
              name="priority"
              label={<span className="font-bold text-gray-700 text-xs">3. Mức độ ưu tiên</span>}
              rules={[{ required: true, message: "Vui lòng chọn mức độ ưu tiên!" }]}
              className="!mb-2"
            >
              <Select
                className="w-full h-10"
                options={[
                  {
                    value: "URGENT",
                    label: (
                      <div className="flex items-center gap-1 font-bold text-rose-600">
                        <VividFireIcon size="sm" />
                        <span>Khẩn cấp</span>
                      </div>
                    ),
                  },
                  { value: "HIGH", label: "⚡ Cao" },
                  { value: "MEDIUM", label: "⭐ Trung bình" },
                  { value: "LOW", label: "🌱 Thấp" },
                ]}
              />
            </Form.Item>
          </div>

          {/* Ghi chú */}
          <Form.Item
            name="note"
            label={<span className="font-semibold text-gray-700 text-xs">Ghi chú</span>}
            className="!mb-2"
          >
            <RichTextEditor
              placeholder="Nhập ghi chú chi tiết hoặc lưu ý cho công việc này..."
              minHeight="90px"
            />
          </Form.Item>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              disabled={isSubmitting}
              onClick={() => setIsModalOpen(false)}
              className="h-9 px-4 rounded-xl font-semibold border-gray-200 text-sm"
            >
              Hủy
            </Button>

            <Button
              type="primary"
              htmlType="submit"
              loading={isSubmitting}
              disabled={isSubmitting}
              className="h-9 px-5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 border-none text-white font-bold shadow-md shadow-rose-200 text-sm"
            >
              {editingTask ? "Cập nhật" : "Lưu công việc"}
            </Button>
          </div>
        </Form>
      </Modal>

      {dragTaskState && dragCursor && (
        <div
          className="fixed z-50 pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-sm border border-rose-300 shadow-[0_8px_24px_rgba(244,63,94,0.18)] text-xs font-semibold text-slate-700 max-w-[280px]"
          style={{ left: dragCursor.x + 14, top: dragCursor.y + 14 }}
        >
          <HolderOutlined className="text-rose-500 shrink-0" />
          <span className="truncate text-rose-700">{dragTaskState.task.title}</span>
          {dragTaskState.overIndex !== dragTaskState.fromIndex && (
            <span className="px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[11px] font-bold shrink-0">
              #{dragTaskState.fromIndex + 1} → #{dragTaskState.overIndex + 1}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
