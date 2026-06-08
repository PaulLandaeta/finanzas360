import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { StoreUseCases } from '../../application/use-cases/store/store.use-cases';
import type { StoreSummary } from '../../domain/store/ports';
import type { Product, Sale, Store } from '../../domain/store/store';
import { isLowStock } from '../../domain/store/store-math';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateProductDto, CreateStoreDto, PeriodQueryDto, RegisterSaleDto } from './dto/store.dto';

export const STORE_USE_CASES = 'STORE_USE_CASES';

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function presentProduct(p: Product): Record<string, unknown> {
  return {
    id: p.id,
    storeId: p.storeId,
    name: p.name,
    category: p.category,
    purchasePrice: p.purchasePrice,
    salePrice: p.salePrice,
    currentStock: p.currentStock,
    minStock: p.minStock,
    lowStock: isLowStock(p),
  };
}

@Controller('stores')
@UseGuards(JwtAuthGuard)
export class StoreController {
  constructor(@Inject(STORE_USE_CASES) private readonly useCases: StoreUseCases) {}

  @Get()
  listStores(@CurrentUser() user: AuthenticatedUser): Promise<Store[]> {
    return this.useCases.listStores(user.id);
  }

  @Get('comparison')
  comparison(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PeriodQueryDto,
  ): Promise<StoreSummary[]> {
    return this.useCases.comparison(user.id, query.month, query.year);
  }

  @Post()
  createStore(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateStoreDto,
  ): Promise<Store> {
    return this.useCases.createStore(user.id, {
      name: dto.name,
      description: dto.description ?? null,
      status: dto.status,
    });
  }

  @Get(':id/products')
  async listProducts(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>[]> {
    const products = await this.useCases.listProducts(user.id, id);
    return products.map(presentProduct);
  }

  @Post(':id/products')
  async createProduct(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateProductDto,
  ): Promise<Record<string, unknown>> {
    const product = await this.useCases.createProduct(user.id, id, {
      name: dto.name,
      category: dto.category ?? null,
      purchasePrice: dto.purchasePrice,
      salePrice: dto.salePrice,
      currentStock: dto.currentStock,
      minStock: dto.minStock,
    });
    return presentProduct(product);
  }

  @Post(':id/sales')
  async registerSale(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RegisterSaleDto,
  ): Promise<Record<string, unknown>> {
    const sale: Sale = await this.useCases.registerSale(user.id, id, {
      productId: dto.productId,
      quantity: dto.quantity,
      date: toDate(dto.date),
    });
    return {
      id: sale.id,
      storeId: sale.storeId,
      productId: sale.productId,
      quantity: sale.quantity,
      unitPrice: sale.unitPrice,
      unitCost: sale.unitCost,
      total: sale.total,
      profit: this.useCases.profitOf(sale),
      date: sale.date.toISOString().slice(0, 10),
    };
  }
}
