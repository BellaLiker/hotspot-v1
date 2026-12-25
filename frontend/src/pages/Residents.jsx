import { useState } from "react";
import { Button, Modal, Popconfirm, Space, Table, Tag } from "antd";
import { send } from "../api";
import { useData } from "../useData";
import FormModal from "../FormModal";

export default function Residents() {
    const [residents, reload] = useData("/residents");
    const [rooms] = useData("/rooms");
    const [packages] = useData("/packages");
    const [modal, setModal] = useState(null); // { type, row }

    const act = async (path, body) => {
        const ok = await send(path, "POST", body);
        if (ok) reload();
        return ok;
    };

    const sync = async () => {
        const r = await send("/sync", "POST");
        if (!r) return;
        reload();
        Modal.info({
            title: "Sync result",
            content: (
                <>
                    <p>Synced: {r.synced}</p>
                    <p>Failed (reset password): {r.failed.join(", ") || "none"}</p>
                    <p>Only on MikroTik (not deleted): {r.onlyOnRouter.join(", ") || "none"}</p>
                </>
            )
        });
    };

    const forms = {
        add: {
            title: "Check in resident",
            path: () => "/residents",
            fields: [
                { name: "name", label: "Name" },
                { name: "phone", label: "Phone", optional: true },
                { name: "room_id", label: "Room", type: "select",
                  options: rooms.map((r) => ({ value: r.id, label: `${r.residence} - ${r.room_no}` })) },
                { name: "username", label: "Wi-Fi username" },
                { name: "password", label: "Wi-Fi password", type: "password" }
            ]
        },
        password: {
            title: "Reset Wi-Fi password",
            path: (row) => `/residents/${row.id}/password`,
            fields: [{ name: "password", label: "New password", type: "password" }]
        },
        pay: {
            title: "Record payment",
            path: (row) => `/residents/${row.id}/pay`,
            fields: [
                { name: "package_id", label: "Package", type: "select",
                  options: packages.filter((p) => Number(p.price) > 0)
                      .map((p) => ({ value: p.id, label: `${p.name} - $${p.price} / ${p.duration_days} days` })) },
                { name: "method", label: "Method", type: "select",
                  options: [{ value: "cash", label: "Cash" }, { value: "khqr", label: "KHQR" }] }
            ]
        }
    };
    const current = modal && forms[modal.type];

    const columns = [
        { title: "Name", dataIndex: "name" },
        { title: "Room", render: (_, r) => `${r.residence} - ${r.room_no}` },
        { title: "Wi-Fi user", dataIndex: "username" },
        { title: "Package", dataIndex: "package" },
        { title: "Expires", dataIndex: "expires_at", render: (v) => v || "-" },
        { title: "Status", render: (_, r) => (
            <>
                <Tag color={r.check_out ? "default" : r.status === "active" ? "green" : "red"}>
                    {r.check_out ? "checked out" : r.status}
                </Tag>
                {r.sync_status === "pending" && <Tag color="orange">pending</Tag>}
            </>
        ) },
        { title: "Actions", render: (_, row) => !row.check_out && (
            <Space wrap>
                <Button size="small" onClick={() => setModal({ type: "pay", row })}>Pay</Button>
                <Button size="small" onClick={() => setModal({ type: "password", row })}>Password</Button>
                <Button size="small" onClick={() => act(`/residents/${row.id}/status`,
                    { status: row.status === "active" ? "disabled" : "active" })}>
                    {row.status === "active" ? "Disable" : "Enable"}
                </Button>
                <Popconfirm title="Check out this resident?" onConfirm={() => act(`/residents/${row.id}/checkout`)}>
                    <Button size="small" danger>Check out</Button>
                </Popconfirm>
            </Space>
        ) }
    ];

    return (
        <>
            <Space style={{ marginBottom: 16 }}>
                <Button type="primary" onClick={() => setModal({ type: "add" })}>Check in</Button>
                <Button onClick={sync}>Sync</Button>
            </Space>
            <Table rowKey="id" dataSource={residents} columns={columns} scroll={{ x: true }} />
            <FormModal
                title={current?.title}
                open={!!current}
                fields={current?.fields || []}
                onClose={() => setModal(null)}
                onSave={(values) => act(current.path(modal.row), values)}
            />
        </>
    );
}
