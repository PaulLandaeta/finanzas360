import { App, Button, Card, Form, Input, Popconfirm, Select, Space, Table, Typography } from 'antd';
import { CategoryKind } from '@finanzas360/shared';
import type { Category } from '../../../domain/types';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  type CreateCategoryPayload,
} from '../../../application/hooks/useCategories';
import { apiErrorMessage } from '../../../infrastructure/api/client';

const KIND_LABEL: Record<CategoryKind, string> = {
  INCOME: 'Ingreso',
  EXPENSE: 'Gasto',
  BOTH: 'Ambos',
};

export function CategoriesPage(): JSX.Element {
  const { message } = App.useApp();
  const [form] = Form.useForm<CreateCategoryPayload>();
  const { data: categories, isLoading } = useCategories();
  const createCategory = useCreateCategory();
  const deleteCategory = useDeleteCategory();

  async function onCreate(values: CreateCategoryPayload): Promise<void> {
    try {
      await createCategory.mutateAsync(values);
      form.resetFields();
      message.success('Categoría creada');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  async function onDelete(id: string): Promise<void> {
    try {
      await deleteCategory.mutateAsync(id);
      message.success('Categoría eliminada');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        Categorías
      </Typography.Title>

      <Card title="Nueva categoría">
        <Form
          form={form}
          layout="inline"
          onFinish={onCreate}
          initialValues={{ kind: CategoryKind.EXPENSE }}
          style={{ rowGap: 12 }}
        >
          <Form.Item name="name" rules={[{ required: true, message: 'Nombre requerido' }]}>
            <Input placeholder="Nombre" />
          </Form.Item>
          <Form.Item name="kind" rules={[{ required: true }]}>
            <Select
              style={{ width: 140 }}
              options={Object.values(CategoryKind).map((k) => ({ label: KIND_LABEL[k], value: k }))}
            />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={createCategory.isPending}>
              Agregar
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Table<Category>
        loading={isLoading}
        rowKey="id"
        dataSource={categories}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Nombre', dataIndex: 'name' },
          {
            title: 'Tipo',
            dataIndex: 'kind',
            render: (kind: CategoryKind) => KIND_LABEL[kind],
          },
          {
            title: 'Acciones',
            key: 'actions',
            render: (_, row) => (
              <Popconfirm
                title="¿Eliminar categoría?"
                okText="Eliminar"
                cancelText="Cancelar"
                onConfirm={() => onDelete(row.id)}
              >
                <Button danger size="small">
                  Eliminar
                </Button>
              </Popconfirm>
            ),
          },
        ]}
      />
    </Space>
  );
}
