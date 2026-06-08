import { App, Button, Card, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../application/auth/auth-context';
import { apiErrorMessage } from '../../../infrastructure/api/client';

interface LoginForm {
  email: string;
  password: string;
}

export function LoginPage(): JSX.Element {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);

  async function onFinish(values: LoginForm): Promise<void> {
    setLoading(true);
    try {
      await login(values.email, values.password);
      navigate('/');
    } catch (error) {
      message.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: 16 }}>
      <Card style={{ width: '100%', maxWidth: 380 }}>
        <Typography.Title level={3} style={{ textAlign: 'center' }}>
          Finanzas 360
        </Typography.Title>
        <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
          <Form.Item
            label="Email"
            name="email"
            rules={[{ required: true, type: 'email', message: 'Email válido requerido' }]}
          >
            <Input autoComplete="email" size="large" />
          </Form.Item>
          <Form.Item
            label="Contraseña"
            name="password"
            rules={[{ required: true, message: 'Contraseña requerida' }]}
          >
            <Input.Password autoComplete="current-password" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            Iniciar sesión
          </Button>
        </Form>
        <Typography.Paragraph style={{ textAlign: 'center', marginTop: 16 }}>
          ¿No tienes cuenta? <Link to="/register">Regístrate</Link>
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
