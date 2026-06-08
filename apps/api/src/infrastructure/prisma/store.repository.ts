import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Product, Sale, Store } from '../../domain/store/store';
import type {
  CreateProductData,
  CreateStoreData,
  RegisterSaleData,
  StoreRepository,
  StoreSummary,
  UpdateStoreData,
} from '../../domain/store/ports';
import { ConflictError, NotFoundError } from '../../domain/shared/errors';
import { Money } from '../../domain/shared/money';
import { periodRange } from '../../domain/shared/period';
import { PrismaService } from './prisma.service';

type ProductRow = Prisma.ProductGetPayload<Record<string, never>>;
type SaleRow = Prisma.SaleGetPayload<Record<string, never>>;

@Injectable()
export class PrismaStoreRepository implements StoreRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toProduct(row: ProductRow): Product {
    return {
      id: row.id,
      storeId: row.storeId,
      name: row.name,
      category: row.category,
      purchasePrice: row.purchasePrice.toFixed(2),
      salePrice: row.salePrice.toFixed(2),
      currentStock: row.currentStock,
      minStock: row.minStock,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private toSale(row: SaleRow): Sale {
    return {
      id: row.id,
      storeId: row.storeId,
      productId: row.productId,
      quantity: row.quantity,
      unitPrice: row.unitPrice.toFixed(2),
      unitCost: row.unitCost.toFixed(2),
      total: row.total.toFixed(2),
      date: row.date,
      createdAt: row.createdAt,
    };
  }

  listStores(userId: string): Promise<Store[]> {
    return this.prisma.store.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  findStore(id: string, userId: string): Promise<Store | null> {
    return this.prisma.store.findFirst({ where: { id, userId } });
  }

  createStore(data: CreateStoreData): Promise<Store> {
    return this.prisma.store.create({ data });
  }

  async updateStore(id: string, userId: string, data: UpdateStoreData): Promise<Store> {
    await this.prisma.store.updateMany({ where: { id, userId }, data });
    return this.prisma.store.findFirstOrThrow({ where: { id, userId } });
  }

  async listProducts(storeId: string, _userId: string): Promise<Product[]> {
    const rows = await this.prisma.product.findMany({
      where: { storeId },
      orderBy: { name: 'asc' },
    });
    return rows.map((r) => this.toProduct(r));
  }

  async findProduct(productId: string, userId: string): Promise<Product | null> {
    const row = await this.prisma.product.findFirst({
      where: { id: productId, store: { userId } },
    });
    return row ? this.toProduct(row) : null;
  }

  async createProduct(data: CreateProductData): Promise<Product> {
    const row = await this.prisma.product.create({
      data: {
        storeId: data.storeId,
        name: data.name,
        category: data.category,
        purchasePrice: new Prisma.Decimal(data.purchasePrice),
        salePrice: new Prisma.Decimal(data.salePrice),
        currentStock: data.currentStock,
        minStock: data.minStock,
      },
    });
    return this.toProduct(row);
  }

  async registerSale(userId: string, data: RegisterSaleData): Promise<Sale> {
    const row = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: data.productId, store: { userId } },
      });
      if (!product) {
        throw new NotFoundError('Producto');
      }
      // Decremento guardado: solo descuenta si el stock alcanza (atómico, evita carreras).
      const decremented = await tx.product.updateMany({
        where: { id: data.productId, currentStock: { gte: data.quantity } },
        data: { currentStock: { decrement: data.quantity } },
      });
      if (decremented.count === 0) {
        throw new ConflictError('Stock insuficiente para registrar la venta');
      }
      return tx.sale.create({
        data: {
          storeId: data.storeId,
          productId: data.productId,
          quantity: data.quantity,
          unitPrice: new Prisma.Decimal(data.unitPrice),
          unitCost: new Prisma.Decimal(data.unitCost),
          total: new Prisma.Decimal(data.total),
          date: data.date,
        },
      });
    });
    return this.toSale(row);
  }

  async comparison(userId: string, month?: number, year?: number): Promise<StoreSummary[]> {
    const date = month && year ? periodRange(month, year) : undefined;
    const dateWindow = date ? { gte: date.start, lt: date.end } : undefined;

    const stores = await this.prisma.store.findMany({ where: { userId } });
    const sales = await this.prisma.sale.findMany({
      where: { store: { userId }, ...(dateWindow ? { date: dateWindow } : {}) },
    });
    const expenseGroups = await this.prisma.expense.groupBy({
      by: ['storeId'],
      where: { userId, storeId: { not: null }, ...(dateWindow ? { date: dateWindow } : {}) },
      _sum: { amount: true },
      orderBy: { storeId: 'asc' },
    });
    const expenseById = new Map(expenseGroups.map((g) => [g.storeId, g._sum.amount]));

    const salesByStore = new Map<string, { total: Money; profit: Money }>();
    for (const s of sales) {
      const acc = salesByStore.get(s.storeId) ?? { total: Money.zero(), profit: Money.zero() };
      acc.total = acc.total.add(Money.of(s.total.toFixed(2)));
      acc.profit = acc.profit.add(
        Money.of(s.unitPrice.toFixed(2)).subtract(Money.of(s.unitCost.toFixed(2))).multiply(s.quantity),
      );
      salesByStore.set(s.storeId, acc);
    }

    return stores
      .map((store) => {
        const agg = salesByStore.get(store.id) ?? { total: Money.zero(), profit: Money.zero() };
        const expenses = Money.of((expenseById.get(store.id) ?? new Prisma.Decimal(0)).toFixed(2));
        return {
          storeId: store.id,
          name: store.name,
          totalSales: agg.total.toString(),
          // Utilidad neta de tienda = utilidad de ventas − gastos de tienda (FR-032 + U1).
          totalProfit: agg.profit.subtract(expenses).toString(),
        };
      })
      .sort((a, b) => Number(b.totalProfit) - Number(a.totalProfit));
  }
}
