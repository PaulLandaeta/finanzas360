import { App, Button, Card, Form, InputNumber, Space, Typography } from 'antd';
import { useEffect } from 'react';
import { useSettings, useUpdateUsdRate } from '../../../application/hooks/useSettings';
import { apiErrorMessage } from '../../../infrastructure/api/client';

export function SettingsPage(): JSX.Element {
  const { message } = App.useApp();
  const { data: settings } = useSettings();
  const update = useUpdateUsdRate();
  const [form] = Form.useForm<{ usdRate: number }>();

  useEffect(() => {
    if (settings) {
      form.setFieldsValue({ usdRate: Number(settings.usdRate) });
    }
  }, [settings, form]);

  async function onSave(): Promise<void> {
    const values = await form.validateFields();
    try {
      await update.mutateAsync(Number(values.usdRate).toFixed(4));
      message.success('Tipo de cambio actualizado');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%', maxWidth: 520 }}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        Configuración
      </Typography.Title>

      <Card title="Tipo de cambio del dólar (USD → BOB)">
        <Typography.Paragraph type="secondary">
          Este valor se usa para convertir tus ingresos y saldos en dólares a bolivianos en todo el
          sistema (dashboard, reportes y capital por banco).
        </Typography.Paragraph>
        <Form form={form} layout="vertical">
          <Form.Item
            name="usdRate"
            label="1 USD equivale a (Bs)"
            rules={[{ required: true, message: 'Requerido' }]}
          >
            <InputNumber min={0.0001} precision={4} step={0.01} style={{ width: 200 }} addonBefore="Bs" />
          </Form.Item>
          <Button type="primary" loading={update.isPending} onClick={onSave}>
            Guardar
          </Button>
        </Form>
      </Card>
    </Space>
  );
}
