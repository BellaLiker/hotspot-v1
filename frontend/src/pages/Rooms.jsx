import { useState } from "react";
import { Button, Space, Table } from "antd";
import { send } from "../api";
import { useData } from "../useData";
import FormModal from "../FormModal";

export default function Rooms() {
    const [residences, reloadResidences] = useData("/residences");
    const [rooms, reloadRooms] = useData("/rooms");
    const [modal, setModal] = useState(null);

    const save = async (values) => {
        const ok = await send(modal === "room" ? "/rooms" : "/residences", "POST", values);
        if (ok) { reloadResidences(); reloadRooms(); }
        return ok;
    };

    return (
        <>
            <Space style={{ marginBottom: 16 }}>
                <Button onClick={() => setModal("residence")}>Add residence</Button>
                <Button type="primary" onClick={() => setModal("room")}>Add room</Button>
            </Space>
            <Table rowKey="id" dataSource={rooms} scroll={{ x: true }} columns={[
                { title: "Residence", dataIndex: "residence" },
                { title: "Room", dataIndex: "room_no" },
                { title: "People", dataIndex: "people" }
            ]} />
            <FormModal
                title={modal === "room" ? "Add room" : "Add residence"}
                open={!!modal}
                onClose={() => setModal(null)}
                onSave={save}
                fields={modal === "room"
                    ? [
                        { name: "residence_id", label: "Residence", type: "select",
                          options: residences.map((r) => ({ value: r.id, label: r.name })) },
                        { name: "room_no", label: "Room number" }
                    ]
                    : [{ name: "name", label: "Residence name" }]}
            />
        </>
    );
}
