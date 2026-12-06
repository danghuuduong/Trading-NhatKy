"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Card,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Steps,
  Tag,
  Popconfirm,
  Spin,
  Empty,
  App,
  Checkbox,
} from "antd";
import type { InputRef } from "antd";
import {
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  MinusCircleOutlined,
  CheckCircleOutlined,
  ApartmentOutlined,
  DownOutlined,
  RightOutlined,
  BulbOutlined,
} from "@ant-design/icons";
import { Method } from "./types";
import { Condition, TimeframeScores } from "../TradingJournal/types";

const TIMEFRAME_ORDER: (keyof TimeframeScores)[] = ["M5", "M15", "M30", "H1", "H2", "H4", "D1"];

export default function TradingMethods() {
  const { message } = App.useApp();
  const [methods, setMethods] = useState<Method[]>([]);
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingMethod, setEditingMethod] = useState<Method | null>(null);

  // State for dynamic steps in the form
  const [formSteps, setFormSteps] = useState<string[]>([]);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const inputRefs = useRef<(InputRef | null)[]>([]);

  const [showSteps, setShowSteps] = useState<string | null>(null);
  const [selectedSubConditions, setSelectedSubConditions] = useState<Record<string, string[]>>({});
  const [selectOpen, setSelectOpen] = useState<boolean>(false);
  const [activeConditionId, setActiveConditionId] = useState<string | null>(null);

  useEffect(() => {
    if (focusIndex !== null && inputRefs.current[focusIndex]) {
      inputRefs.current[focusIndex]?.focus();
      setFocusIndex(null);
    }
  }, [focusIndex, formSteps]);

  const [form] = Form.useForm();
  const watchedConditionIds: string[] = Form.useWatch("conditionIds", form) || [];

  // Sync form values when modal opens
  useEffect(() => {
    if (isModalOpen) {
      setSelectOpen(false);
      setActiveConditionId(null);
      if (editingMethod) {
        form.setFieldsValue({
          name: editingMethod.name,
          conditionIds: editingMethod.conditionIds || [],
        });
        setSelectedSubConditions(editingMethod.linkedSubConditions || {});
      } else {
        form.resetFields();
        setSelectedSubConditions({});
      }
    }
  }, [isModalOpen, editingMethod, form]);

  const getConditionPoints = (condId: string, subIds: string[]) => {
    const cond = conditions.find((c) => c.id === condId);
    if (!cond?.subConditions) return 0;
    return cond.subConditions
      .filter((s) => subIds.includes(s.id))
      .reduce((sum, s) => sum + (Number(s.bonusPoints) || 0), 0);
  };

  const toggleSubCondition = (condId: string, subId: string) => {
    setSelectedSubConditions((prev) => {
      const current = prev[condId] || [];
      const exists = current.includes(subId);
      const next = exists ? current.filter((id) => id !== subId) : [...current, subId];
      return { ...prev, [condId]: next };
    });
  };

  // Load methods and conditions
  const fetchData = async () => {
    setLoading(true);
    try {
      const [methodsRes, conditionsRes] = await Promise.all([
        fetch("/api/methods"),
        fetch("/api/conditions"),
      ]);

      if (!methodsRes.ok || !conditionsRes.ok) {
        throw new Error("Failed to load data");
      }

      const methodsData = await methodsRes.json();
      const conditionsData = await conditionsRes.json();

      setMethods(methodsData);
      setConditions(conditionsData);
    } catch (error: any) {
      message.error("Lỗi khi tải dữ liệu: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Open modal for adding
  const handleAddClick = () => {
    setEditingMethod(null);
    setFormSteps([""]); // Start with 1 empty step
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleEditClick = (method: Method) => {
    setEditingMethod(method);
    setFormSteps(method.steps.length > 0 ? [...method.steps] : [""]);
    setIsModalOpen(true);
  };

  // Delete a method
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/methods?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete method");
      message.success("Xóa phương pháp thành công");
      fetchData();
    } catch (error: any) {
      message.error("Lỗi khi xóa: " + error.message);
    }
  };

  // Add step to form
  const addStepField = () => {
    setFormSteps([...formSteps, ""]);
    setFocusIndex(formSteps.length);
  };

  // Add step directly after a specific index (when pressing Enter)
  const addStepFieldAfter = (index: number) => {
    const updated = [...formSteps];
    updated.splice(index + 1, 0, "");
    setFormSteps(updated);
    setFocusIndex(index + 1);
  };

  // Remove step from form
  const removeStepField = (index: number) => {
    const updated = formSteps.filter((_, idx) => idx !== index);
    // If no steps left, keep at least one empty step
    setFormSteps(updated.length > 0 ? updated : [""]);
  };

  // Handle step text change
  const handleStepChange = (index: number, value: string) => {
    const updated = [...formSteps];
    updated[index] = value;
    setFormSteps(updated);
  };

  // Handle modal submit
  const handleModalSubmit = async (values: any) => {
    // Filter out empty steps
    const cleanedSteps = formSteps.map(s => s.trim()).filter(s => s !== "");

    if (cleanedSteps.length === 0) {
      message.warning("Vui lòng nhập ít nhất một bước trong quy trình!");
      return;
    }

    const condIds: string[] = values.conditionIds || [];
    const cleanedLinkedSubs: Record<string, string[]> = {};
    condIds.forEach((cid) => {
      if (selectedSubConditions[cid] && selectedSubConditions[cid].length > 0) {
        cleanedLinkedSubs[cid] = selectedSubConditions[cid];
      }
    });

    const payload = {
      name: values.name,
      conditionIds: condIds,
      linkedSubConditions: cleanedLinkedSubs,
      steps: cleanedSteps,
    };

    try {
      let url = "/api/methods";
      let methodType = "POST";

      if (editingMethod) {
        url = `/api/methods?id=${editingMethod.id}`;
        methodType = "PUT";
      }

      const res = await fetch(url, {
        method: methodType,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save method");

      message.success(
        editingMethod
          ? "Cập nhật phương pháp thành công"
          : "Thêm phương pháp mới thành công"
      );

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      message.error("Lỗi khi lưu phương pháp: " + error.message);
    }
  };

  // Map condition details for rendering
  const getConditionName = (id: string) => {
    const cond = conditions.find((c) => c.id === id);
    return cond ? cond.name : "Chỉ báo không xác định";
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-600 to-[#ff8800] flex items-center justify-center shadow-md shadow-orange-200 text-white text-lg shrink-0">
            <BulbOutlined />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800 tracking-tight m-0">Chiến Lược</h2>
            <p className="text-xs sm:text-sm text-gray-500 m-0 mt-0.5">
              Quản lý các chiến lược, chỉ báo kỹ thuật và thiết lập quy trình.
            </p>
          </div>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleAddClick}
          className="h-11 px-5 rounded-xl bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-500 hover:to-cyan-600 border-none text-gray-900 font-bold shadow-md shadow-cyan-100/50 transition-all duration-200 self-start sm:self-auto"
        >
          Thêm phương pháp
        </Button>
      </div>

      {/* List of Strategies (Full width, stacked row by row) */}
      {methods.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <Empty
            description={
              <span className="text-gray-400">
                Chưa có phương pháp giao dịch nào. Hãy bắt đầu bằng cách thêm phương pháp mới!
              </span>
            }
          />
        </div>
      ) : (

        <div className="flex flex-col gap-2.5 w-full">
          {methods.map((method) => (
            <div
              key={method.id}
              className="bg-white p-3 sm:p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-cyan-200 transition-all duration-300 w-full group flex flex-col gap-3"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-2">
                <div className="flex flex-row items-center gap-2 min-w-0">
                  <h3 className="font-bold text-sm sm:text-lg text-gray-800 tracking-tight group-hover:text-cyan-600 transition-colors truncate">
                    {method.name}
                  </h3>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-100">
                    {method.steps.length} bước
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="default"
                    icon={<EditOutlined className="text-cyan-600" />}
                    onClick={() => handleEditClick(method)}
                    size="small"
                    className="rounded-lg border-gray-200 hover:border-cyan-400"
                  />
                  <Popconfirm
                    title="Xóa phương pháp này?"
                    description="Tất cả cài đặt quy trình của phương pháp sẽ bị xóa vĩnh viễn."
                    onConfirm={() => handleDelete(method.id)}
                    okText="Xóa"
                    cancelText="Hủy"
                    okButtonProps={{ danger: true }}
                  >
                    <Button
                      type="default"
                      danger
                      icon={<DeleteOutlined className="text-rose-500" />}
                      size="small"
                      className="rounded-lg border-rose-200"
                    />
                  </Popconfirm>
                </div>
              </div>

              {/* Conditions */}
              < div className="flex flex-col gap-1.5" >
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  Chỉ báo sử dụng
                </span>

                <div className="flex flex-wrap gap-1.5">
                  {method.conditionIds && method.conditionIds.length > 0 ? (
                    method.conditionIds.map((condId) => {
                      const cond = conditions.find((c) => c.id === condId);
                      const subIds = method.linkedSubConditions?.[condId] || [];
                      const linkedSubs = (cond?.subConditions || []).filter((s) =>
                        subIds.includes(s.id)
                      );

                      const totalPts = linkedSubs.reduce(
                        (sum, s) => sum + (Number(s.bonusPoints) || 0),
                        0
                      );

                      return (
                        <div key={condId} className="inline-flex flex-wrap items-center gap-1">
                          <Tag
                            color="cyan"
                            className="rounded-md px-2 py-0.5 text-[11px] font-semibold m-0"
                          >
                            {getConditionName(condId)}
                            {totalPts > 0 ? ` ${totalPts}đ` : ""}
                          </Tag>
                          {linkedSubs.map((sub) => (
                            <Tag
                              key={sub.id}
                              className="rounded-md px-2 py-0.5 text-[11px] font-medium m-0 bg-gray-50 border-gray-200 text-gray-700"
                            >
                              <span className="font-bold text-cyan-700 mr-1">
                                [{sub.timeframe}]
                              </span>
                              {sub.name}
                            </Tag>
                          ))}
                        </div>
                      );
                    })
                  ) : (
                    <span className="text-xs text-gray-400 italic">
                      Không liên kết chỉ báo nào
                    </span>
                  )}
                </div>
              </div>

              {/* Steps toggle */}
              <div>
                <button
                  onClick={() =>
                    setShowSteps(showSteps === method.id ? null : method.id)
                  }
                  className="flex items-center gap-2 text-xs font-semibold text-cyan-700 hover:text-cyan-900 transition-colors cursor-pointer"
                >
                  {showSteps === method.id ? (
                    <>
                      <DownOutlined />
                      <span>Ẩn quy trình</span>
                    </>
                  ) : (
                    <>
                      <RightOutlined />
                      <span>Xem quy trình</span>
                    </>
                  )}

                  <span className="text-gray-400 font-medium">
                    ({method.steps.length} bước)
                  </span>
                </button>

                {showSteps === method.id && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 mt-2">
                    {method.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-gray-50 border border-gray-200 hover:bg-cyan-50/50 hover:border-cyan-300 transition-all flex gap-2.5 items-start"
                      >
                        <div className="w-6 h-6 rounded-md bg-cyan-100 border border-cyan-200 text-cyan-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </div>

                        <p className="text-xs text-gray-700 font-medium leading-relaxed min-w-0 break-words">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
          }
        </div >

      )}

      {/* Create / Edit Modal */}
      <Modal
        title={
          <span className="text-base font-bold text-gray-800">
            {editingMethod ? "Cập nhật Phương pháp" : "Thêm Phương pháp mới"}
          </span>
        }
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        centered
        destroyOnHidden
        className="rounded-2xl overflow-hidden"
        width="min(600px, 95vw)"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleModalSubmit}
          className="pt-4 space-y-4"
        >
          {/* Method Name */}
          <Form.Item
            name="name"
            label={<span className="font-bold text-gray-700 text-xs">Tên Phương pháp</span>}
            rules={[{ required: true, message: "Vui lòng nhập tên phương pháp!" }]}
          >
            <Input
              placeholder="Ví dụ: SMC + Quasimodo, Breakout D1, EMA Cross..."
              className="h-11 rounded-xl border-gray-200 hover:border-cyan-400 focus:border-cyan-400 focus:shadow-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  inputRefs.current[0]?.focus();
                }
              }}
            />
          </Form.Item>

          {/* Condition multi-select */}
          <Form.Item
            name="conditionIds"
            label={
              <span className="font-bold text-gray-700 text-xs">
                Liên kết Chỉ báo (từ danh sách Điều kiện sẵn có)
              </span>
            }
          >
            <Select
              mode="multiple"
              open={selectOpen}
              onOpenChange={(open) => {
                setSelectOpen(open);
                if (open) setActiveConditionId(null);
              }}
              onSelect={(val: string) => {
                setActiveConditionId(val);
                setSelectOpen(false);
              }}
              onDeselect={(val: string) => {
                if (activeConditionId === val) setActiveConditionId(null);
              }}
              tagRender={(props) => {
                const { value, closable, onClose } = props;
                const condId = String(value);
                const pts = getConditionPoints(condId, selectedSubConditions[condId] || []);
                return (
                  <Tag
                    color="cyan"
                    closable={closable}
                    onClose={onClose}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectOpen(false);
                      setActiveConditionId(activeConditionId === condId ? null : condId);
                    }}
                    className="rounded-md mx-1 my-1 px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                  >
                    {getConditionName(condId)}
                    {pts > 0 ? ` - ${pts}đ` : ""}
                  </Tag>
                );
              }}
              placeholder="Chọn chỉ báo sẽ sài trong phương pháp này..."
              className="w-full rounded-xl"
              style={{ width: "100%" }}
              classNames={{ popup: { root: "rounded-xl" } }}
              options={conditions.map((c) => ({
                label: c.name,
                value: c.id,
              }))}
            />
          </Form.Item>

          {/* Khung thời gian & nội dung bên trong của chỉ báo vừa click */}
          {activeConditionId && watchedConditionIds.includes(activeConditionId) && (() => {
            const cond = conditions.find((c) => c.id === activeConditionId);
            if (!cond) return null;
            const subs = cond.subConditions || [];
            const selectedIds = selectedSubConditions[activeConditionId] || [];
            const pts = getConditionPoints(activeConditionId, selectedIds);

            return (
              <div className="p-3 rounded-xl bg-gray-50/80 border border-cyan-200 space-y-2 max-h-60 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-cyan-700">{cond.name}</span>
                    {pts > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        {pts}đ
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveConditionId(null)}
                    className="text-[11px] font-semibold text-cyan-600 hover:text-cyan-800 cursor-pointer"
                  >
                    Xong
                  </button>
                </div>

                {subs.length === 0 ? (
                  <p className="text-[11px] text-gray-400 italic m-0">
                    Chỉ báo này chưa có điều kiện con theo khung thời gian.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {TIMEFRAME_ORDER.map((tf) => {
                      const tfSubs = subs.filter((s) => s.timeframe === tf);
                      if (tfSubs.length === 0) return null;

                      return (
                        <div key={tf} className="space-y-1">
                          <span className="inline-block px-1.5 py-0.5 rounded bg-cyan-100/80 text-cyan-800 text-[10px] font-bold">
                            {tf}
                          </span>
                          <div className="flex flex-col gap-1 pl-1">
                            {tfSubs.map((sub) => (
                              <Checkbox
                                key={sub.id}
                                checked={selectedIds.includes(sub.id)}
                                onChange={() => toggleSubCondition(activeConditionId, sub.id)}
                                className="text-xs text-gray-700"
                              >
                                <span>{sub.name}</span>
                                <span className="ml-1.5 text-[10px] font-semibold text-emerald-600">
                                  +{sub.bonusPoints}đ
                                </span>
                              </Checkbox>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Dynamic Steps Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-gray-700 text-xs">Quy trình từng bước</span>
              <Button
                type="dashed"
                onClick={addStepField}
                icon={<PlusOutlined />}
                size="small"
                className="rounded-lg text-cyan-600 hover:text-cyan-700 border-cyan-200 hover:border-cyan-300 text-xs font-semibold"
              >
                Thêm bước
              </Button>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {formSteps.map((stepText, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <div className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 shadow-sm shrink-0">
                    S{index + 1}
                  </div>
                  <Input
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    placeholder={`Nội dung bước ${index + 1} (Ví dụ: Chờ giá hồi về vùng FVG của H4...)`}
                    value={stepText}
                    onChange={(e) => handleStepChange(index, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        addStepFieldAfter(index);
                      }
                    }}
                    className="h-10 rounded-xl border-gray-200 hover:border-cyan-400 focus:border-cyan-400 focus:shadow-none"
                  />
                  <Button
                    type="text"
                    danger
                    icon={<MinusCircleOutlined className="text-gray-400 hover:text-rose-500" />}
                    onClick={() => removeStepField(index)}
                    className="flex items-center justify-center rounded-lg hover:bg-rose-50"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-50">
            <Button
              onClick={() => setIsModalOpen(false)}
              className="h-10 px-5 rounded-xl font-semibold border-gray-200 hover:border-cyan-400 hover:text-cyan-500"
            >
              Hủy
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              className="h-10 px-6 rounded-xl bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-500 hover:to-cyan-600 border-none text-gray-900 font-bold shadow-md shadow-cyan-100"
            >
              {editingMethod ? "Cập nhật" : "Lưu"}
            </Button>
          </div>
        </Form>
      </Modal>
    </div >
  );
}
