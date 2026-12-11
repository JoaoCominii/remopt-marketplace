"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Grid,
  IconButton,
  InputAdornment,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import SearchIcon from "@mui/icons-material/Search";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import RefreshIcon from "@mui/icons-material/Refresh";
import { Product } from "@/types/product";
import { fetchProducts } from "@/services/api";
import { formatCurrencyBRL } from "@/utils/formatters";

interface ProductListProps {
  /** Callback opcional acionado ao clicar em "Adicionar ao carrinho" */
  onAddToCart?: (product: Product, quantity: number) => void;
  /** Token alterado pelo checkout para solicitar atualização de estoque. */
  refreshToken?: number;
  /** Bloqueia alterações no carrinho durante o envio do checkout. */
  additionsDisabled?: boolean;
}

/**
 * Componente responsável por listar os produtos do catálogo,
 * exibir estados de carregamento/erro, permitir busca por nome
 * e selecionar a quantidade desejada respeitando o estoque disponível.
 */
export default function ProductList({
  onAddToCart,
  refreshToken = 0,
  additionsDisabled = false,
}: ProductListProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  // Armazena a quantidade selecionada por produto (chave: product.id)
  const [quantities, setQuantities] = useState<Record<number, number>>({});

  /**
   * Carrega os produtos da API e inicializa o seletor de quantidade em 1.
   */
  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchProducts();
      setProducts(data);

      // Inicializa quantidade padrão 1 para cada produto com estoque
      const initialQuantities: Record<number, number> = {};
      data.forEach((product) => {
        initialQuantities[product.id] = product.stock > 0 ? 1 : 0;
      });
      setQuantities(initialQuantities);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os produtos.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    /** Carrega os dados iniciais sem atualizar estado antes da resposta assíncrona. */
    async function loadInitialProducts() {
      try {
        const data = await fetchProducts();
        if (!isActive) return;

        setError(null);
        setProducts(data);
        const initialQuantities: Record<number, number> = {};
        data.forEach((product) => {
          initialQuantities[product.id] = product.stock > 0 ? 1 : 0;
        });
        setQuantities(initialQuantities);
      } catch (err) {
        if (!isActive) return;
        const message =
          err instanceof Error
            ? err.message
            : "Não foi possível carregar os produtos.";
        setError(message);
      } finally {
        if (isActive) setLoading(false);
      }
    }

    void loadInitialProducts();
    /** Mantém a vitrine sincronizada se a administração alterar o catálogo. */
    const handleCatalogUpdate = () => {
      void loadProducts();
    };
    window.addEventListener("catalog-products-updated", handleCatalogUpdate);

    return () => {
      isActive = false;
      window.removeEventListener("catalog-products-updated", handleCatalogUpdate);
    };
  }, [loadProducts, refreshToken]);

  /**
   * Atualiza a quantidade selecionada de um produto garantindo os limites [1, stock].
   */
  const handleQuantityChange = (product: Product, delta: number) => {
    setQuantities((prev) => {
      const current = prev[product.id] ?? 1;
      const next = Math.min(Math.max(1, current + delta), product.stock);
      return { ...prev, [product.id]: next };
    });
  };

  /**
   * Filtra os produtos pelo termo digitado no campo de busca.
   */
  const filteredProducts = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();
    if (!normalized) return products;

    return products.filter((product) =>
      product.name.toLowerCase().includes(normalized)
    );
  }, [products, searchTerm]);

  // Estado de carregamento: exibe Skeletons no formato dos cards
  if (loading) {
    return (
      <Grid container spacing={3}>
        {Array.from({ length: 6 }).map((_, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, md: 4 }}>
            <Card variant="outlined" sx={{ p: 2 }}>
              <Skeleton variant="text" width="70%" height={32} />
              <Skeleton variant="text" width="40%" height={28} sx={{ my: 1 }} />
              <Skeleton variant="text" width="50%" height={24} />
              <Skeleton variant="rectangular" height={40} sx={{ mt: 2, borderRadius: 1 }} />
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  }

  // Estado de erro de rede ou API: exibe alerta com opção de tentar novamente
  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button
            color="inherit"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={loadProducts}
          >
            Tentar novamente
          </Button>
        }
      >
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Barra de busca por nome do produto */}
      <Box sx={{ mb: 3 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Buscar produto por nome..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      {/* Lista vazia após filtro ou catálogo sem itens */}
      {filteredProducts.length === 0 ? (
        <Alert severity="info">
          {products.length === 0
            ? "Nenhum produto cadastrado no momento."
            : "Nenhum produto encontrado para a busca informada."}
        </Alert>
      ) : (
        <Grid container spacing={3}>
          {filteredProducts.map((product) => {
            const isOutOfStock = product.stock === 0;
            const selectedQty = quantities[product.id] ?? 1;

            return (
              <Grid key={product.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Card
                  variant="outlined"
                  sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <CardContent>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        mb: 1,
                      }}
                    >
                      <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
                        {product.name}
                      </Typography>

                      {/* Badge visual para produtos sem estoque */}
                      {isOutOfStock && (
                        <Chip label="Esgotado" color="error" size="small" />
                      )}
                    </Stack>

                    <Typography
                      variant="h5"
                      color="primary"
                      sx={{ fontWeight: "bold", mb: 1 }}
                    >
                      {formatCurrencyBRL(product.price)}
                    </Typography>

                    <Typography
                      variant="body2"
                      color={isOutOfStock ? "error.main" : "text.secondary"}
                    >
                      {isOutOfStock
                        ? "Indisponível no estoque"
                        : `Disponível em estoque: ${product.stock}`}
                    </Typography>
                  </CardContent>

                  <CardActions sx={{ px: 2, pb: 2, pt: 0, flexDirection: "column", gap: 1.5 }}>
                    {/* Seletor de quantidade */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "space-between",
                        width: "100%",
                      }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        Quantidade:
                      </Typography>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <IconButton
                          size="small"
                          aria-label={`Diminuir quantidade de ${product.name}`}
                          disabled={additionsDisabled || isOutOfStock || selectedQty <= 1}
                          onClick={() => handleQuantityChange(product, -1)}
                        >
                          <RemoveIcon fontSize="small" />
                        </IconButton>

                        <Typography
                          variant="body1"
                          sx={{ minWidth: 24, textAlign: "center", fontWeight: 500 }}
                        >
                          {isOutOfStock ? 0 : selectedQty}
                        </Typography>

                        <IconButton
                          size="small"
                          aria-label={`Aumentar quantidade de ${product.name}`}
                          disabled={additionsDisabled || isOutOfStock || selectedQty >= product.stock}
                          onClick={() => handleQuantityChange(product, 1)}
                        >
                          <AddIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>

                    {/* Botão de adicionar ao carrinho (desabilitado se esgotado) */}
                    <Button
                      fullWidth
                      variant="contained"
                      startIcon={<ShoppingCartIcon />}
                      disabled={additionsDisabled || isOutOfStock}
                      onClick={() => onAddToCart?.(product, selectedQty)}
                    >
                      {isOutOfStock ? "Esgotado" : "Adicionar ao carrinho"}
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Box>
  );
}
