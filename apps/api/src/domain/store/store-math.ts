import { Money } from '../shared/money';

export function isLowStock(product: { currentStock: number; minStock: number }): boolean {
  return product.currentStock < product.minStock;
}

// Utilidad de una venta = (precio de venta − precio de compra) × cantidad (FR-032).
export function saleProfit(unitPrice: string, unitCost: string, quantity: number): Money {
  return Money.of(unitPrice).subtract(Money.of(unitCost)).multiply(quantity);
}
