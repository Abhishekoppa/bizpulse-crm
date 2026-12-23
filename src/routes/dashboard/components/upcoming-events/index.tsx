import { useCallback, useEffect, useState } from "react";

import {
  CalendarOutlined,
  DeleteOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import {
  App,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  List,
  Modal,
  Popconfirm,
  Select,
  Skeleton as AntdSkeleton,
} from "antd";
import dayjs, { type Dayjs } from "dayjs";

import { Text } from "@/components";
import {
  apiDelete,
  apiGet,
  apiPost,
  useAuth,
  useSocketEvent,
} from "@/providers/bizpulse";
import { formatDateDDMMYYYY } from "@/utilities";

import {
  type EventItem,
  getRecordId,
  unwrapArrayResponse,
  unwrapObjectResponse,
} from "../../types";

const COLOR_OPTIONS = [
  { label: "Indigo (Review)", value: "#1D4ED8" },
  { label: "Emerald (Client Call)", value: "#059669" },
  { label: "Amber (Follow-up)", value: "#D97706" },
  { label: "Coral (Deadline)", value: "#DC2626" },
];

type EventFormValues = {
  title: string;
  color: string;
  startDate: Dayjs;
  endDate: Dayjs;
};

export const CalendarUpcomingEvents = () => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const canManageEvents = user?.role === "Admin" || user?.role === "Manager";

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<EventFormValues>();

  const fetchEvents = useCallback(async () => {
    try {
      setIsError(false);
      const res = await apiGet<unknown>("/api/events");
      const items = unwrapArrayResponse<EventItem>(res)
        .slice()
        .sort(
          (a, b) =>
            dayjs(a.startDate).valueOf() - dayjs(b.startDate).valueOf(),
        );
      setEvents(items);
    } catch {
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useSocketEvent("demo:reset", () => {
    fetchEvents();
  });

  useSocketEvent("event:created", () => {
    fetchEvents();
  });

  useSocketEvent("event:deleted", () => {
    fetchEvents();
  });

  const handleOpenModal = () => {
    const defaultStart = dayjs().add(1, "day").hour(10).minute(0).second(0);
    form.setFieldsValue({
      title: "",
      color: "#1D4ED8",
      startDate: defaultStart,
      endDate: defaultStart.add(1, "hour"),
    });
    setModalOpen(true);
  };

  const handleCreateEvent = async (values: EventFormValues) => {
    if (values.endDate.isBefore(values.startDate)) {
      message.warning("End date/time must be after start date/time");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: values.title.trim(),
        color: values.color,
        startDate: values.startDate.toISOString(),
        endDate: values.endDate.toISOString(),
      };
      const res = await apiPost<unknown>("/api/events", payload);
      const created = unwrapObjectResponse<EventItem>(res);
      if (created && created.title) {
        setEvents((prev) =>
          [...prev, created].sort(
            (a, b) =>
              dayjs(a.startDate).valueOf() - dayjs(b.startDate).valueOf(),
          ),
        );
      } else {
        await fetchEvents();
      }
      message.success("Event scheduled");
      setModalOpen(false);
      form.resetFields();
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Failed to create event",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!eventId) return;
    const prev = events;
    setEvents((cur) => cur.filter((e) => getRecordId(e) !== eventId));
    try {
      await apiDelete(`/api/events/${eventId}`);
      message.success("Event removed");
    } catch (err) {
      setEvents(prev);
      message.error(
        err instanceof Error ? err.message : "Failed to remove event",
      );
    }
  };

  return (
    <>
      <Card
        className="fintech-card"
        style={{ height: "100%", minHeight: 430 }}
        styles={{
          header: { padding: "14px 20px" },
          body: { padding: 0, maxHeight: 368, overflowY: "auto" },
        }}
        title={
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  backgroundColor: "#EFF6FF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <CalendarOutlined style={{ color: "#1D4ED8", fontSize: 15 }} />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#0F172A" }}>
                  Upcoming Events
                </div>
                <div style={{ fontSize: 12, fontWeight: 400, color: "#667085" }}>
                  Scheduled reviews &amp; client meetings
                </div>
              </div>
            </div>

            {canManageEvents && (
              <Button
                size="small"
                type="default"
                icon={<PlusOutlined />}
                onClick={handleOpenModal}
                style={{ borderRadius: 8, fontWeight: 500 }}
              >
                Add
              </Button>
            )}
          </div>
        }
      >
        {isLoading ? (
          <List
            itemLayout="horizontal"
            dataSource={Array.from({ length: 5 }).map((_, index) => ({
              id: index,
            }))}
            renderItem={() => (
              <List.Item className="event-row">
                <div style={{ display: "flex", gap: 12, width: "100%" }}>
                  <AntdSkeleton.Avatar active size={10} shape="circle" />
                  <div style={{ flex: 1 }}>
                    <AntdSkeleton.Button
                      active
                      size="small"
                      style={{ width: "55%", height: 12, display: "block" }}
                    />
                    <AntdSkeleton.Button
                      active
                      size="small"
                      style={{
                        width: "85%",
                        height: 15,
                        marginTop: 8,
                        display: "block",
                      }}
                    />
                  </div>
                </div>
              </List.Item>
            )}
          />
        ) : isError ? (
          <div
            style={{
              height: 260,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              padding: 20,
              color: "#DC2626",
              fontSize: 13,
            }}
          >
            <span>Could not load upcoming events.</span>
            <Button size="small" onClick={fetchEvents}>
              Retry
            </Button>
          </div>
        ) : events.length === 0 ? (
          <NoEvent canManageEvents={canManageEvents} onAdd={handleOpenModal} />
        ) : (
          <List
            itemLayout="horizontal"
            split={false}
            dataSource={events.slice(0, 8)}
            renderItem={(item) => {
              const id = getRecordId(item);
              const start = dayjs(item.startDate);
              const end = dayjs(item.endDate);
              const dotColor = item.color || "#1D4ED8";

              return (
                <List.Item className="event-row">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 10,
                      width: "100%",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 12,
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      <div
                        style={{
                          marginTop: 6,
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          backgroundColor: dotColor,
                          boxShadow: `0 0 0 4px ${dotColor}22`,
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          className="tabular-nums"
                          style={{
                            fontSize: 12,
                            fontWeight: 500,
                            color: "#667085",
                            marginBottom: 2,
                          }}
                        >
                          {formatDateDDMMYYYY(item.startDate)} ·{" "}
                          {start.isValid() ? start.format("HH:mm") : "--:--"} –{" "}
                          {end.isValid() ? end.format("HH:mm") : "--:--"}
                        </div>
                        <Text
                          ellipsis={{ tooltip: item.title }}
                          strong
                          style={{
                            fontSize: 13.5,
                            color: "#0F172A",
                            display: "block",
                          }}
                        >
                          {item.title}
                        </Text>
                      </div>
                    </div>

                    {canManageEvents && id && (
                      <Popconfirm
                        title="Remove this event?"
                        okText="Remove"
                        cancelText="Cancel"
                        okButtonProps={{ danger: true }}
                        onConfirm={() => handleDeleteEvent(id)}
                      >
                        <Button
                          className="bizpulse-event-delete"
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          aria-label="Delete event"
                        />
                      </Popconfirm>
                    )}
                  </div>
                </List.Item>
              );
            }}
          />
        )}
      </Card>

      <Modal
        open={modalOpen}
        title="Schedule Upcoming Event"
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        okText="Create Event"
        confirmLoading={submitting}
        width={460}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateEvent}
          style={{ marginTop: 12 }}
        >
          <Form.Item
            label="Event Title"
            name="title"
            rules={[
              { required: true, message: "Please enter an event title" },
              { max: 120, message: "Title must be 120 characters or fewer" },
            ]}
          >
            <Input placeholder="e.g., Q4 Review with Tata Digital" />
          </Form.Item>

          <Form.Item
            label="Category Color"
            name="color"
            rules={[{ required: true }]}
          >
            <Select options={COLOR_OPTIONS} />
          </Form.Item>

          <Form.Item
            label="Start Date & Time"
            name="startDate"
            rules={[{ required: true, message: "Select a start date & time" }]}
          >
            <DatePicker
              showTime={{ format: "HH:mm" }}
              format="DD/MM/YYYY HH:mm"
              style={{ width: "100%" }}
            />
          </Form.Item>

          <Form.Item
            label="End Date & Time"
            name="endDate"
            rules={[{ required: true, message: "Select an end date & time" }]}
          >
            <DatePicker
              showTime={{ format: "HH:mm" }}
              format="DD/MM/YYYY HH:mm"
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

const NoEvent = ({
  canManageEvents,
  onAdd,
}: {
  canManageEvents: boolean;
  onAdd: () => void;
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      height: 280,
      color: "#667085",
      fontSize: 13,
      gap: 10,
      padding: 20,
    }}
  >
    <CalendarOutlined style={{ fontSize: 22, color: "#98A2B3" }} />
    <span>No upcoming events scheduled</span>
    {canManageEvents && (
      <Button size="small" icon={<PlusOutlined />} onClick={onAdd}>
        Schedule Event
      </Button>
    )}
  </div>
);
