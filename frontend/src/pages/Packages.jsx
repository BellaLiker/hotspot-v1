import { useState } from "react";
import { Button, Table } from "antd";
import { send } from "../api";
import { useData } from "../useData";
import FormModal from "../FormModal";

const fields = [
    { name: "name", label: "Name" },
    { name: "download_mbps", label: "Download (Mbps)", type: "number" },
    { name: "upload_mbps", label: "Upload (Mbps)", type: "number" },
    { name: "max_devices", label: "Devices", type: "number" },
    { name: "idle_timeout_min", label: "Idle timeout (minutes)", type: "number" },
    { name: "price", label: "Price ($), 0 = free", type: "number" },
    { name: "duration_days", label: "Days (paid only)", type: "number", optional: true }
];

export default function Packages() {
    const [packages, reload] = useData("/packages");
    const [edit, setEdit] = useState(null);

    const save = async (values) => {
        const ok = await send(edit.id ? `/packages/${edit.id}` : "/packages", edit.id ? "PUT" : "POST", values);
        if (ok) reload();
        return ok;
    };

    return (
        <>
            <Button type="primary" style={{ marginBottom: 16 }}
                onClick={() => setEdit({ max_devices: 1, idle_timeout_min: 5, price: 0 })}>
                Add package
            </Button>
            <Table rowKey="id" dataSource={packages} scroll={{ x: true }} columns={[
                { title: "Name", dataIndex: "name" },
                { title: "Down / Up (Mbps)", render: (_, p) => `${p.download_mbps} / ${p.upload_mbps}` },
                { title: "Devices", dataIndex: "max_devices" },
                { title: "Price ($)", dataIndex: "price" },
                { title: "Days", dataIndex: "duration_days", render: (v) => v || "-" },
                { title: "", render: (_, p) => <Button size="small" onClick={() => setEdit(p)}>Edit</Button> }
            ]} />
            <FormModal title="Package" open={!!edit} initial={edit} fields={fields}
                onClose={() => setEdit(null)} onSave={save} />
        </>
    );
}
