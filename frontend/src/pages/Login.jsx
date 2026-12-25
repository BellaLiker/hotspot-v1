import { Button, Card, Form, Input, message } from "antd";
import { api } from "../api";

export default function Login({ onLogin }) {
    const submit = (values) =>
        api("/auth/login", "POST", values).then(onLogin).catch((err) => message.error(err.message));
    return (
        <Card title="HotSpot Manager" style={{ maxWidth: 360, margin: "80px auto" }}>
            <Form layout="vertical" onFinish={submit}>
                <Form.Item name="username" label="Username" rules={[{ required: true }]}><Input /></Form.Item>
                <Form.Item name="password" label="Password" rules={[{ required: true }]}><Input.Password /></Form.Item>
                <Button type="primary" htmlType="submit" block>Log in</Button>
            </Form>
        </Card>
    );
}
