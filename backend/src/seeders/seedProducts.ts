import Product from '../models/Product';

/**
 * Lista inicial de produtos para popular o banco na primeira subida.
 *
 * Requisitos atendidos:
 * - Pelo menos 10 produtos de exemplo (tem 12)
 * - Estoques variados
 * - Pelo menos 1 produto sem estoque (stock: 0 -> "Esgotado")
 * - Preços em centavos inteiros (ex: 1990 = R$ 19,90; 10 = R$ 0,10; 20 = R$ 0,20)
 */
const INITIAL_PRODUCTS = [
  { name: 'Café Especial Torrado 250g', priceCents: 2890, stock: 15 },
  { name: 'Arroz Integral Orgânico 1kg', priceCents: 1250, stock: 24 },
  { name: 'Azeite de Oliva Extra Virgem 500ml', priceCents: 4590, stock: 8 },
  { name: 'Chocolate Amargo 70% Cacau 100g', priceCents: 1490, stock: 20 },
  { name: 'Leite Vegetal de Aveia 1L', priceCents: 1650, stock: 12 },
  { name: 'Granola Artesanal com Mel 400g', priceCents: 2190, stock: 10 },
  { name: 'Pão de Fermentação Natural 500g', priceCents: 1800, stock: 6 },
  { name: 'Mel Silvestre Puro 300g', priceCents: 3200, stock: 9 },
  { name: 'Chá Verde Matcha Lata 50g', priceCents: 5490, stock: 0 }, // Produto esgotado
  { name: 'Castanha de Caju Torrada 200g', priceCents: 2690, stock: 14 },
  { name: 'Bala de Goma Unitária', priceCents: 10, stock: 50 }, // Ótimo para testar R$ 0,10 + R$ 0,20
  { name: 'Paçoca Rolha Unitária', priceCents: 20, stock: 40 },
];

/**
 * Popula a tabela `products` caso esteja vazia.
 *
 * Idempotência: verificar `Product.count() > 0` antes de inserir garante que
 * reiniciar o container ou rodar o servidor novamente não duplique produtos.
 */
export async function seedProducts(): Promise<void> {
  const count = await Product.count();

  if (count > 0) {
    console.log(`[Seed] Tabela products já possui ${count} registro(s). Seed ignorado.`);
    return;
  }

  await Product.bulkCreate(INITIAL_PRODUCTS);
  console.log(`[Seed] ${INITIAL_PRODUCTS.length} produtos iniciais inseridos com sucesso.`);
}
