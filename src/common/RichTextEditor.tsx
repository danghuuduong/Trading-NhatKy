
"use client";

import React, { useRef, useEffect } from "react";
import "quill/dist/quill.snow.css";

interface RichTextEditorProps {
  value?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  minHeight?: string;
}

export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Ghi chú thêm về lệnh này...",
  autoFocus = false,
  minHeight = "140px",
}: RichTextEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    containerRef.current.innerHTML = "";

    const editorElement = document.createElement("div");
    containerRef.current.appendChild(editorElement);

    import("quill").then((QuillModule) => {
      if (!containerRef.current) return;

      const Quill = QuillModule.default;

      const Size = Quill.import("attributors/style/size") as any;
      const Color = Quill.import("attributors/style/color") as any;
      const Background = Quill.import("attributors/style/background") as any;

      Size.whitelist = ["12px", "14px", "16px", "18px", "20px", "24px", "32px"];

      Quill.register(Size, true);
      Quill.register(Color, true);
      Quill.register(Background, true);

      const quill = new Quill(editorElement, {
        theme: "snow",
        placeholder,
        modules: {
          toolbar: [
            ["bold", "italic", "underline"],
            [{ color: [] }, { background: [] }],
            [{ size: ["12px", "14px", "16px", "18px", "20px", "24px", "32px"] }],
          ],
        },
      });

      quillRef.current = quill;

      // Cho phép vùng nhập tự tăng chiều cao
      quill.container.style.height = "auto";
      quill.container.style.flex = "1 1 auto";
      quill.container.style.minHeight = "0";

      quill.root.style.height = "auto";
      quill.root.style.boxSizing = "border-box";
      quill.root.style.minHeight = `calc(${minHeight} - 42px)`;
      quill.root.style.maxHeight = "calc(80dvh - 42px)";
      quill.root.style.overflowY = "auto";

      if (value) {
        quill.root.innerHTML = value;
      }

      quill.on("text-change", () => {
        const html = quill.root.innerHTML;

        if (html === "<p><br></p>" || html === "") {
          onChange?.("");
        } else {
          onChange?.(html);
        }
      });

      if (autoFocus) {
        setTimeout(() => {
          quillRef.current?.focus();
        }, 100);
      }
    });

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      quillRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!quillRef.current) return;

    const currentValue = quillRef.current.root.innerHTML;
    const normalizedValue = value || "";

    if (currentValue !== normalizedValue) {
      quillRef.current.root.innerHTML = normalizedValue;
    }
  }, [value]);

  return (
    <div
      className="quill-editor-wrapper border border-gray-200 rounded-xl bg-white shadow-sm flex flex-col focus-within:border-cyan-400 focus-within:ring-1 focus-within:ring-cyan-200 transition-all"
      style={{
        minHeight,
        maxHeight: "75dvh",
        overflow: "hidden",
      }}
    >
      <div ref={containerRef} className="flex flex-col flex-1 min-h-0" />
    </div>
  );
}
