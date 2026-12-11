"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import { fetchOrders, Order } from "@/services/api";
import { formatCentsBRL } from "@/utils/formatters";

interface OrderHistoryProps {
  /** Atualiza o histórico depois que o checkout registrar uma nova compra. */
  refreshToken?: number;
}

/** Formata data e hora de forma consistente para a localidade brasileira. */
function formatOrderDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Data indisponível";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

/** Lista as compras realizadas com totais e preços registrados no pedido. */
export default function OrderHistory({ refreshToken = 0 }: OrderHistoryProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** Carrega novamente os pedidos e limpa um erro anterior quando há sucesso. */
  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      setOrders(await fetchOrders());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Não foi possível carregar o histórico de compras."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    /** Evita atualizar estado se o componente for desmontado durante a requisição. */
    async function loadInitialOrders() {
      try {
        const result = await fetchOrders();
        if (isActive) {
          setOrders(result);
          setError(null);
        }
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar o histórico de compras."
          );
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    void loadInitialOrders();
    return () => {
      isActive = false;
    };
  }, [refreshToken]);

  return (
    <Box
      id="order-history"
      component="section"
      aria-labelledby="order-history-title"
      sx={{ mt: 5, scrollMarginTop: 16 }}
    >
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}
      >
        <Box>
          <Typography
            id="order-history-title"
            variant="h5"
            component="h2"
            sx={{ fontWeight: 700 }}
          >
            Histórico de compras
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Consulte seus pedidos e os valores registrados em cada compra.
          </Typography>
        </Box>
        {!isLoading && !error && orders.length > 0 && (
          <Button
            aria-label="Atualizar histórico de compras"
            startIcon={<RefreshIcon />}
            onClick={loadOrders}
          >
            Atualizar
          </Button>
        )}
      </Stack>

      {isLoading ? (
        <Stack spacing={2} aria-label="Carregando histórico de compras">
          {[1, 2].map((item) => (
            <Card key={item} variant="outlined">
              <CardContent>
                <Skeleton width="45%" height={30} />
                <Skeleton width="30%" />
                <Skeleton width="80%" sx={{ mt: 2 }} />
              </CardContent>
            </Card>
          ))}
        </Stack>
      ) : error ? (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<RefreshIcon />}
              onClick={loadOrders}
            >
              Tentar novamente
            </Button>
          }
        >
          {error}
        </Alert>
      ) : orders.length === 0 ? (
        <Alert severity="info">Nenhuma compra realizada ainda.</Alert>
      ) : (
        <Stack spacing={2}>
          {orders.map((order) => (
            <Card
              key={order.id}
              component="article"
              variant="outlined"
              aria-labelledby={`order-title-${order.id}`}
            >
              <CardContent>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
                >
                  <Box>
                    <Typography
                      id={`order-title-${order.id}`}
                      variant="h6"
                      component="h3"
                      sx={{ fontWeight: 600 }}
                    >
                      Compra #{order.id}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatOrderDate(order.createdAt)}
                    </Typography>
                  </Box>
                  <Typography variant="h6" color="primary" sx={{ fontWeight: 700 }}>
                    Total: {formatCentsBRL(order.totalCents)}
                  </Typography>
                </Stack>

                <Divider sx={{ my: 2 }} />
                <Stack spacing={1.5}>
                  {order.items.map((item, index) => (
                    <Stack
                      key={`${order.id}-${item.productId}-${index}`}
                      direction={{ xs: "column", sm: "row" }}
                      spacing={0.5}
                      sx={{ justifyContent: "space-between" }}
                    >
                      <Box>
                        <Typography variant="body1" sx={{ fontWeight: 500 }}>
                          {item.productName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {item.quantity} × {formatCentsBRL(item.unitPriceCents)}
                        </Typography>
                      </Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        Subtotal: {formatCentsBRL(item.subtotalCents)}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
}
