import {
  AppstoreOutlined,
  BankOutlined,
  BulbOutlined,
  CreditCardOutlined,
  DashboardOutlined,
  SettingOutlined,
  WalletOutlined,
  FileTextOutlined,
  HeartOutlined,
  LineChartOutlined,
  LogoutOutlined,
  RiseOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  SyncOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import { Button, Grid, Layout, Menu, Typography } from 'antd';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../application/auth/auth-context';

const { Header, Sider, Content } = Layout;

const MENU = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/accounts', icon: <WalletOutlined />, label: 'Cuentas y capital' },
  { key: '/incomes', icon: <RiseOutlined />, label: 'Ingresos' },
  { key: '/recurring-incomes', icon: <SyncOutlined />, label: 'Ingresos recurrentes' },
  { key: '/expenses', icon: <AppstoreOutlined />, label: 'Gastos' },
  { key: '/expenses/daughter', icon: <HeartOutlined />, label: 'Gastos hija' },
  { key: '/loans', icon: <BankOutlined />, label: 'Préstamos (por cobrar)' },
  { key: '/debts', icon: <CreditCardOutlined />, label: 'Deudas (por pagar)' },
  { key: '/businesses', icon: <ShopOutlined />, label: 'Emprendimientos' },
  { key: '/stores', icon: <ShoppingCartOutlined />, label: 'Tiendas' },
  { key: '/subscriptions', icon: <SyncOutlined />, label: 'Suscripciones' },
  { key: '/services', icon: <BulbOutlined />, label: 'Servicios' },
  { key: '/reports', icon: <FileTextOutlined />, label: 'Reportes' },
  { key: '/reports/comparison', icon: <LineChartOutlined />, label: 'Comparativo' },
  { key: '/categories', icon: <TagsOutlined />, label: 'Categorías' },
  { key: '/settings', icon: <SettingOutlined />, label: 'Configuración' },
];

export function AppLayout(): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [collapsed, setCollapsed] = useState(false);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        breakpoint="md"
        collapsedWidth={isMobile ? 0 : 80}
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="light"
      >
        <div style={{ height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography.Text strong>{collapsed ? 'F360' : 'Finanzas 360'}</Typography.Text>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={MENU}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            paddingInline: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 12,
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <Typography.Text type="secondary">{user?.email}</Typography.Text>
          <Button icon={<LogoutOutlined />} onClick={logout}>
            Salir
          </Button>
        </Header>
        <Content style={{ margin: 16 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
