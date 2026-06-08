import { BusinessStatus } from '@finanzas360/shared';
import { BusinessUseCases } from '../../../src/application/use-cases/business/business.use-cases';
import type { Business } from '../../../src/domain/business/business';
import type {
  BusinessRepository,
  BusinessSummary,
  CreateBusinessData,
  UpdateBusinessData,
} from '../../../src/domain/business/ports';

class FakeBusinessRepository implements BusinessRepository {
  businesses: Business[] = [];
  movements = 0;
  summaries: BusinessSummary[] = [];
  private seq = 0;

  list(userId: string): Promise<Business[]> {
    return Promise.resolve(this.businesses.filter((b) => b.userId === userId));
  }
  findById(id: string, userId: string): Promise<Business | null> {
    return Promise.resolve(this.businesses.find((b) => b.id === id && b.userId === userId) ?? null);
  }
  create(data: CreateBusinessData): Promise<Business> {
    const b: Business = { id: `b-${++this.seq}`, createdAt: new Date(), ...data };
    this.businesses.push(b);
    return Promise.resolve(b);
  }
  update(id: string, userId: string, data: UpdateBusinessData): Promise<Business> {
    const b = this.businesses.find((x) => x.id === id && x.userId === userId)!;
    Object.assign(b, data);
    return Promise.resolve(b);
  }
  delete(id: string, userId: string): Promise<void> {
    this.businesses = this.businesses.filter((b) => !(b.id === id && b.userId === userId));
    return Promise.resolve();
  }
  countMovements(): Promise<number> {
    return Promise.resolve(this.movements);
  }
  summary(): Promise<BusinessSummary | null> {
    return Promise.resolve(this.summaries[0] ?? null);
  }
  comparison(): Promise<BusinessSummary[]> {
    return Promise.resolve(this.summaries);
  }
}

const USER = 'user-1';

describe('BusinessUseCases', () => {
  let repo: FakeBusinessRepository;
  let uc: BusinessUseCases;

  beforeEach(() => {
    repo = new FakeBusinessRepository();
    uc = new BusinessUseCases(repo);
  });

  it('crea y lista emprendimientos', async () => {
    await uc.create(USER, { name: 'Tienda', type: 'retail', description: null, status: BusinessStatus.ACTIVE });
    const list = await uc.list(USER);
    expect(list).toHaveLength(1);
  });

  it('bloquea la eliminación si tiene movimientos asociados', async () => {
    const b = await uc.create(USER, {
      name: 'Tienda',
      type: 'retail',
      description: null,
      status: BusinessStatus.ACTIVE,
    });
    repo.movements = 3;
    await expect(uc.remove(USER, b.id)).rejects.toThrow('no puede eliminarse');
  });

  it('permite eliminar si no tiene movimientos', async () => {
    const b = await uc.create(USER, {
      name: 'Tienda',
      type: 'retail',
      description: null,
      status: BusinessStatus.ACTIVE,
    });
    repo.movements = 0;
    await expect(uc.remove(USER, b.id)).resolves.toBeUndefined();
  });

  it('falla con 404 al actuar sobre un emprendimiento ajeno', async () => {
    await expect(uc.update('otro', 'inexistente', { name: 'x' })).rejects.toThrow('no encontrado');
  });
});
