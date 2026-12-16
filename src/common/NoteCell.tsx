"use client";

import React, { useState, useEffect } from "react";
import { Button, Modal } from "antd";
import { EyeOutlined } from "@ant-design/icons";
import dynamic from "next/dynamic";

const RichTextEditor = dynamic(() => import("./RichTextEditor"), { ssr: false });

export interface NoteCellProps {
  id: string;
  note?: string;
  modalTitle?: string;
  placeholder?: string;
  isCompleted?: boolean;
  maxWidthClass?: string;
  emptyText?: React.ReactNode;
  onSave: (id: string, note: string) => Promise<void>;
}

/**
 * Ô hiển thị ghi chú 1 dòng (tự động rút gọn bằng ...) và mở Modal chỉnh sửa chỉ gồm khung Ghi chú.
 */
export default function NoteCell({
  id,
  note = "",
  modalTitle = "Ghi chú",
  placeholder = "Nhập ghi chú chi tiết...",
  emptyText = "-",
  isCompleted = false,
  maxWidthClass = "max-w-[240px]",
  onSave,
}: NoteCellProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tempNote, setTempNote] = useState(note);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setTempNote(note);
  }, [note]);

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTempNote(note);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (tempNote !== note) {
        await onSave(id, tempNote);
      }
      setIsModalOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setTempNote(note);
    setIsModalOpen(false);
  };

  return (
    <>
      <div
        className={`cursor-pointer px-2.5 py-1 rounded-md border border-gray-200
           transition-all duration-200 group relative min-h-[26px] ${maxWidthClass} flex items-center pr-7 ${isCompleted ? "opacity-60" : ""}`}
        onClick={handleOpen}
      >
        {note ? (
          <>
            <div className="ql-snow w-full overflow-hidden cursor-pointer">
              <div
                className={`ql-editor note-content !p-0 !h-auto cursor-pointer !min-h-0 !overflow-hidden !whitespace-normal 
                  line-clamp-1 [&_p]:!inline [&_p]:!mr-1 text-[14px] text-gray-800 ${isCompleted ? "line-through" : ""}`}
                dangerouslySetInnerHTML={{ __html: note }}
              />
            </div>
            <EyeOutlined className="absolute right-2 top-1/2 -translate-y-1/2 text-cyan-500 opacity-70 group-hover:opacity-100" />
          </>
        ) : (
          <span className="text-gray-400 italic text-xs">
            {emptyText}
          </span>
        )}
      </div>

      <Modal
        title={
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gradient-to-r from-rose-500 to-amber-500" />
            <span className="text-sm font-bold text-gray-800 truncate max-w-150">
              {modalTitle}
            </span>
          </div>
        }
        centered
        open={isModalOpen}
        onCancel={handleCancel}
        footer={null}
        destroyOnHidden
        width="min(700px, 95vw)"
      >
        <div className="pt-2 space-y-3" onClick={(e) => e.stopPropagation()}>
          <div>
            <RichTextEditor
              value={tempNote}
              onChange={setTempNote}
              placeholder={placeholder}
              autoFocus
              minHeight="140px"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              disabled={isSaving}
              onClick={handleCancel}
              className="h-9 px-4 rounded-xl font-semibold border-gray-200 text-sm"
            >
              Hủy
            </Button>
            <Button
              type="primary"
              loading={isSaving}
              disabled={isSaving}
              onClick={handleSave}
              className="h-9 px-5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 border-none text-white font-bold shadow-md shadow-rose-200 text-sm"
            >
              Lưu ghi chú
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
