import { Form, Input, InputNumber, Modal, Select } from "antd";

// A popup form. fields: { name, label, type, options, optional }
export default function FormModal({ title, open, fields, initial, onClose, onSave }) {
    const [form] = Form.useForm();
    const submit = async () => {
        const values = await form.validateFields();
        if (await onSave(values)) onClose();
    };
    return (
        <Modal title={title} open={open} onOk={submit} onCancel={onClose} okText="Save" destroyOnHidden>
            <Form form={form} layout="vertical" initialValues={initial} preserve={false}>
                {fields.map((f) => (
                    <Form.Item key={f.name} name={f.name} label={f.label} rules={[{ required: !f.optional }]}>
                        {f.type === "number" ? <InputNumber min={0} style={{ width: "100%" }} />
                            : f.type === "password" ? <Input.Password autoComplete="new-password" />
                            : f.type === "select" ? <Select options={f.options} showSearch optionFilterProp="label" />
                            : <Input />}
                    </Form.Item>
                ))}
            </Form>
        </Modal>
    );
}
