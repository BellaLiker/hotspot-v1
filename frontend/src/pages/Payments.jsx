import { Table } from "antd";
import { useData } from "../useData";

export default function Payments() {
    const [payments] = useData("/payments");
    return (
        <Table rowKey="id" dataSource={payments} scroll={{ x: true }} columns={[
            { title: "Date", dataIndex: "paid_at" },
            { title: "Resident", dataIndex: "resident" },
            { title: "Package", dataIndex: "package" },
            { title: "Amount ($)", dataIndex: "amount" },
            { title: "Method", dataIndex: "method" }
        ]} />
    );
}
