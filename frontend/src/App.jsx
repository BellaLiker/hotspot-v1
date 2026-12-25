import { useEffect, useState } from "react";
import { Button, Layout, Menu, Space } from "antd";
import { api, send } from "./api";
import FormModal from "./FormModal";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Rooms from "./pages/Rooms";
import Residents from "./pages/Residents";
import Packages from "./pages/Packages";
import Online from "./pages/Online";
import Payments from "./pages/Payments";

const pages = {
    Dashboard, Residents, Rooms, Packages, "Online users": Online, Payments
};

export default function App() {
    const [admin, setAdmin] = useState(undefined);
    const [page, setPage] = useState("Dashboard");
    const [changing, setChanging] = useState(false);

    useEffect(() => { api("/auth/me").then(setAdmin).catch(() => setAdmin(null)); }, []);

    if (admin === undefined) return null;
    if (!admin) return <Login onLogin={setAdmin} />;

    const Page = pages[page];
    return (
        <Layout style={{ minHeight: "100vh" }}>
            <Layout.Header style={{ display: "flex", gap: 16 }}>
                <Menu theme="dark" mode="horizontal" style={{ flex: 1, minWidth: 0 }}
                    selectedKeys={[page]} onClick={(e) => setPage(e.key)}
                    items={Object.keys(pages).map((key) => ({ key, label: key }))} />
                <Space>
                    <Button size="small" onClick={() => setChanging(true)}>Password</Button>
                    <Button size="small" onClick={() => api("/auth/logout", "POST").then(() => setAdmin(null))}>
                        Log out
                    </Button>
                </Space>
            </Layout.Header>
            <Layout.Content style={{ padding: 24 }}><Page /></Layout.Content>
            <FormModal title="Change admin password" open={changing} onClose={() => setChanging(false)}
                onSave={(v) => send("/auth/change-password", "POST", v)}
                fields={[
                    { name: "oldPassword", label: "Old password", type: "password" },
                    { name: "newPassword", label: "New password (8 or more)", type: "password" }
                ]} />
        </Layout>
    );
}
