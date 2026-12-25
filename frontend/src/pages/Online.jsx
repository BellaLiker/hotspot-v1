import { Button, Table } from "antd";
import { send } from "../api";
import { useData } from "../useData";

export default function Online() {
    const [sessions, reload] = useData("/online");
    const disconnect = async (id) => {
        if (await send(`/online/${encodeURIComponent(id)}`, "DELETE")) reload();
    };
    return (
        <>
            <Button style={{ marginBottom: 16 }} onClick={reload}>Refresh</Button>
            <Table rowKey=".id" dataSource={sessions} scroll={{ x: true }} columns={[
                { title: "User", dataIndex: "user" },
                { title: "IP", dataIndex: "address" },
                { title: "Device (MAC)", dataIndex: "mac-address" },
                { title: "Online time", dataIndex: "uptime" },
                { title: "", render: (_, s) => (
                    <Button size="small" danger onClick={() => disconnect(s[".id"])}>Disconnect</Button>
                ) }
            ]} />
        </>
    );
}
