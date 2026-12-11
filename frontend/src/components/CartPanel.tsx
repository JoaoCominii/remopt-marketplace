"use client";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import RemoveIcon from "@mui/icons-material/Remove";
import { useCart } from "@/context/CartContext";
import { formatCentsBRL, getPriceCents } from "@/utils/formatters";

interface CartPanelProps {
  /** Informa se o checkout está em andamento para bloquear ações duplicadas. */
  isSubmitting: boolean;
  /** Inicia o envio da compra para a API. */
  onCheckout: () => void;
}

/** Exibe os itens, controles de quantidade e totais do carrinho. */
export default function CartPanel({ isSubmitting, onCheckout }: CartPanelProps) {
  const { items, totalCents, updateItemQuantity, removeItem, clearCart } = useCart();

  return (
    <Card component="section" variant="outlined" aria-labelledby="cart-title">
      <CardContent>
        <Stack
          direction="row"
          sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}
        >
          <Typography
            id="cart-title"
            variant="h5"
            component="h2"
            sx={{ fontWeight: 700 }}
          >
            Seu carrinho
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {items.length} {items.length === 1 ? "produto" : "produtos"}
          </Typography>
        </Stack>

        {items.length === 0 ? (
          <Alert severity="info">Seu carrinho está vazio.</Alert>
        ) : (
          <>
            <Stack spacing={2} divider={<Divider flexItem />}>
              {items.map(({ product, quantity }) => {
                const unitPriceCents = getPriceCents(
                  product.price,
                  product.priceCents
                );
                const subtotalCents = unitPriceCents * quantity;

                return (
                  <Box key={product.id}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ justifyContent: "space-between", alignItems: "flex-start" }}
                    >
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                          {product.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {formatCentsBRL(unitPriceCents)} cada · Subtotal: {formatCentsBRL(subtotalCents)}
                        </Typography>
                      </Box>
                      <IconButton
                        aria-label={`Remover ${product.name} do carrinho`}
                        color="error"
                        disabled={isSubmitting}
                        onClick={() => removeItem(product.id)}
                        size="small"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Stack>

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", mt: 1 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        Quantidade:
                      </Typography>
                      <IconButton
                        aria-label={`Diminuir quantidade de ${product.name} no carrinho`}
                        disabled={isSubmitting || quantity <= 1}
                        onClick={() =>
                          updateItemQuantity(product.id, quantity - 1)
                        }
                        size="small"
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <Typography
                        aria-live="polite"
                        sx={{ minWidth: 24, textAlign: "center" }}
                      >
                        {quantity}
                      </Typography>
                      <IconButton
                        aria-label={`Aumentar quantidade de ${product.name} no carrinho`}
                        disabled={isSubmitting || quantity >= product.stock}
                        onClick={() =>
                          updateItemQuantity(product.id, quantity + 1)
                        }
                        size="small"
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                      <Typography variant="caption" color="text.secondary">
                        Limite: {product.stock}
                      </Typography>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>

            <Divider sx={{ my: 2 }} />
            <Stack
              direction="row"
              sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}
            >
              <Typography variant="h6" component="p">
                Total
              </Typography>
              <Typography variant="h6" color="primary" sx={{ fontWeight: 700 }}>
                {formatCentsBRL(totalCents)}
              </Typography>
            </Stack>
            <Stack spacing={1}>
              <Button
                fullWidth
                variant="contained"
                disabled={items.length === 0 || isSubmitting}
                onClick={onCheckout}
              >
                {isSubmitting ? "Finalizando compra…" : "Finalizar compra"}
              </Button>
              <Button
                fullWidth
                color="inherit"
                disabled={isSubmitting}
                onClick={clearCart}
              >
                Limpar carrinho
              </Button>
            </Stack>
          </>
        )}
      </CardContent>
    </Card>
  );
}
