/**
 * Representa um produto retornado pela API do REMOPT Marketplace.
 */
export interface Product {
  id: number;
  name: string;
  /** Preço unitário em reais (pode vir como número ou string decimal do banco) */
  price: number | string;
  stock: number;
  createdAt?: string;
  updatedAt?: string;
}
