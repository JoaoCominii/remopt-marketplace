"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import CartPanel from "@/components/CartPanel";
import OrderHistory from "@/components/OrderHistory";
import ProductList from "@/components/ProductList";
import { CartProvider, useCart } from "@/context/CartContext";
import { createOrder } from "@/services/api";

/** Conecta o catálogo e o painel ao mesmo estado de carrinho. */
function MarketplaceContent() {
  const { addItem, items, clearCart } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [feedback, setFeedback] = useState<{
    severity: "success" | "error";
    message: string;
  } | null>(null);

  /** Envia apenas os identificadores e quantidades; preço e estoque são validados no backend. */
  async function handleCheckout() {
    if (items.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await createOrder({
        items: items.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
      });

      clearCart();
      setRefreshToken((currentToken) => currentToken + 1);
      setFeedback({
        severity: "success",
        message: "Compra realizada com sucesso! O estoque foi atualizado.",
      });
    } catch (error) {
      setFeedback({
        severity: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível finalizar a compra. Tente novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {feedback && (
        <Alert
          severity={feedback.severity}
          role={feedback.severity === "error" ? "alert" : "status"}
          sx={{ mb: 3 }}
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <ProductList
            onAddToCart={addItem}
            refreshToken={refreshToken}
            additionsDisabled={isSubmitting}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <CartPanel
            isSubmitting={isSubmitting}
            onCheckout={handleCheckout}
          />
        </Grid>
      </Grid>
      <OrderHistory refreshToken={refreshToken} />
    </>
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
