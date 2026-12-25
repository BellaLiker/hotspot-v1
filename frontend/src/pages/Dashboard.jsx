import { Alert, Button, Card, Col, Row, Statistic } from "antd";
import { useData } from "../useData";

export default function Dashboard() {
    const [d, reload] = useData("/dashboard", null);
    if (!d) return null;
    const cards = [
        ["Residents", d.residents], ["Rooms", d.rooms], ["Active accounts", d.activeAccounts],
        ["Online sessions", d.router.sessions ?? "-"], ["Expiring in 7 days", d.expiringSoon],
        ["Pending sync", d.pending], ["Income this month ($)", d.incomeThisMonth]
    ];
    return (
        <>
            <Alert
                style={{ marginBottom: 16 }}
                type={d.router.online ? "success" : "error"}
                message={d.router.online
                    ? `MikroTik online: ${d.router.board}, RouterOS ${d.router.version}, ${d.router.freeMemoryMB} MB free`
                    : "MikroTik is not reachable"}
                action={<Button size="small" onClick={reload}>Refresh</Button>}
            />
            <Row gutter={[16, 16]}>
                {cards.map(([title, value]) => (
                    <Col xs={12} md={6} key={title}><Card><Statistic title={title} value={value} /></Card></Col>
                ))}
            </Row>
        </>
    );
}
