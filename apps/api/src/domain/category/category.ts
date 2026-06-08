import type { CategoryKind } from '@finanzas360/shared';

export interface Category {
  id: string;
  userId: string;
  name: string;
  kind: CategoryKind;
  parentId: string | null;
  createdAt: Date;
}
