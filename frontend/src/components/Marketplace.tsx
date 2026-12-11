"use client";

import Grid from "@mui/material/Grid";
import CartPanel from "@/components/CartPanel";
import ProductList from "@/components/ProductList";
import { CartProvider, useCart } from "@/context/CartContext";

/** Conecta o catálogo e o painel ao mesmo estado de carrinho. */
function MarketplaceContent() {
  const { addItem } = useCart();

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 8 }}>
        <ProductList onAddToCart={addItem} />
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        <CartPanel />
      </Grid>
    </Grid>
  );
}

/** Configura o estado compartilhado do carrinho para a página do marketplace. */
export default function Marketplace() {
  return (
    <CartProvider>
      <MarketplaceContent />
    </CartProvider>
  );
}
