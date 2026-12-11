"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import RefreshIcon from "@mui/icons-material/Refresh";
import { Product } from "@/types/product";
import {
  createProduct,
  fetchProducts,
  ProductPayload,
  updateProduct,
} from "@/services/api";
import { formatCentsBRL, getPriceCents } from "@/utils/formatters";

interface ProductFormState {
  name: string;
  price: string;
  stock: string;
}

const EMPTY_FORM: ProductFormState = { name: "", price: "", stock: "0" };

/** Converte o valor digitado em reais para centavos após validar até duas casas. */
function parsePriceToCents(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

  const price = Number(normalized);
  if (!Number.isFinite(price) || price < 0) return null;

  return Math.round(price * 100);
}

/** Painel administrativo simples para cadastrar produtos e editar o catálogo. */
export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    severity: "success" | "error";
    message: string;
  } | null>(null);

  /** Busca o catálogo atual para exibir produtos e permitir selecionar um para edição. */
  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      setProducts(await fetchProducts());
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os produtos."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    /** Evita atualizar estado se a página for desmontada durante a consulta. */
    async function loadInitialProducts() {
      try {
        const result = await fetchProducts();
        if (isActive) {
          setProducts(result);
          setLoadError(null);
        }
      } catch (error) {
        if (isActive) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os produtos."
          );
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    void loadInitialProducts();
    return () => {
      isActive = false;
    };
  }, []);

  /** Preenche o formulário com os dados do produto selecionado na tabela. */
  function handleSelectProduct(product: Product) {
    setSelectedProduct(product);
    setForm({
      name: product.name,
      price: (getPriceCents(product.price, product.priceCents) / 100).toFixed(2),
      stock: String(product.stock),
    });
    setFeedback(null);
  }

  /** Retorna o formulário ao modo de cadastro de um novo produto. */
  function handleNewProduct() {
    setSelectedProduct(null);
    setForm(EMPTY_FORM);
    setFeedback(null);
  }

  /** Valida os campos e persiste o cadastro ou edição pela API. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const name = form.name.trim();
    if (!name) {
      setFeedback({ severity: "error", message: "Informe o nome do produto." });
      return;
    }

    const priceCents = parsePriceToCents(form.price);
    if (priceCents === null) {
      setFeedback({
        severity: "error",
        message: "Informe um preço válido, com no máximo duas casas decimais.",
      });
      return;
    }

    const stock = Number(form.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      setFeedback({
        severity: "error",
        message: "O estoque deve ser um número inteiro maior ou igual a zero.",
      });
      return;
    }

    const payload: ProductPayload = { name, priceCents, stock };
    setIsSaving(true);

    try {
      if (selectedProduct) {
        await updateProduct(selectedProduct.id, payload);
        setFeedback({
          severity: "success",
          message: `Produto "${name}" atualizado com sucesso.`,
        });
      } else {
        await createProduct(payload);
        setFeedback({
          severity: "success",
          message: `Produto "${name}" cadastrado com sucesso.`,
        });
      }

      /** Notifica a vitrine para refletir imediatamente as alterações do catálogo. */
      window.dispatchEvent(new Event("catalog-products-updated"));
      setSelectedProduct(null);
      setForm(EMPTY_FORM);
      await loadProducts();
    } catch (error) {
      setFeedback({
        severity: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar o produto.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Stack spacing={3}>
      {feedback && (
        <Alert
          severity={feedback.severity}
          role={feedback.severity === "error" ? "alert" : "status"}
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}

      <Card component="section" variant="outlined" aria-labelledby="product-form-title">
        <CardContent>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 2 }}
          >
            <Box>
              <Typography
                id="product-form-title"
                variant="h5"
                component="h2"
                sx={{ fontWeight: 700 }}
              >
                {selectedProduct ? "Editar produto" : "Cadastrar produto"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Informe o nome, o preço em reais e o estoque disponível.
              </Typography>
            </Box>
            {selectedProduct && (
              <Button startIcon={<AddIcon />} onClick={handleNewProduct}>
                Novo produto
              </Button>
            )}
          </Stack>

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <Stack spacing={2}>
              <TextField
                label="Nome do produto"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                required
                fullWidth
                slotProps={{ htmlInput: { maxLength: 255 } }}
              />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Preço (R$)"
                  value={form.price}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, price: event.target.value }))
                  }
                  placeholder="Ex.: 19,90"
                  inputMode="decimal"
                  required
                  fullWidth
                  helperText="Use vírgula ou ponto e até duas casas decimais."
                />
                <TextField
                  label="Estoque"
                  type="number"
                  value={form.stock}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, stock: event.target.value }))
                  }
                  required
                  fullWidth
                  slotProps={{ htmlInput: { min: 0, step: 1 } }}
                />
              </Stack>
              <Stack direction="row" spacing={1}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={isSaving}
                  startIcon={
                    isSaving ? <CircularProgress size={18} color="inherit" /> : <AddIcon />
                  }
                >
                  {isSaving
                    ? "Salvando…"
                    : selectedProduct
                      ? "Salvar alterações"
                      : "Cadastrar produto"}
                </Button>
                {selectedProduct && (
                  <Button disabled={isSaving} onClick={handleNewProduct}>
                    Cancelar edição
                  </Button>
                )}
              </Stack>
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <Box component="section" aria-labelledby="product-list-title">
        <Stack
          direction="row"
          sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}
        >
          <Box>
            <Typography
              id="product-list-title"
              variant="h5"
              component="h2"
              sx={{ fontWeight: 700 }}
            >
              Produtos cadastrados
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Selecione um produto para editar nome, preço ou estoque.
            </Typography>
          </Box>
          <Button
            aria-label="Atualizar lista de produtos"
            startIcon={<RefreshIcon />}
            onClick={loadProducts}
            disabled={isLoading || isSaving}
          >
            Atualizar
          </Button>
        </Stack>

        {loadError ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={loadProducts}>
                Tentar novamente
              </Button>
            }
          >
            {loadError}
          </Alert>
        ) : isLoading ? (
          <Stack sx={{ alignItems: "center", py: 4 }}>
            <CircularProgress aria-label="Carregando produtos" />
          </Stack>
        ) : products.length === 0 ? (
          <Alert severity="info">Nenhum produto cadastrado.</Alert>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table aria-label="Produtos cadastrados">
              <TableHead>
                <TableRow>
                  <TableCell>Produto</TableCell>
                  <TableCell align="right">Preço</TableCell>
                  <TableCell align="right">Estoque</TableCell>
                  <TableCell align="right">Ação</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id} hover>
                    <TableCell component="th" scope="row">
                      {product.name}
                    </TableCell>
                    <TableCell align="right">
                      {formatCentsBRL(
                        getPriceCents(product.price, product.priceCents)
                      )}
                    </TableCell>
                    <TableCell align="right">{product.stock}</TableCell>
                    <TableCell align="right">
                      <Button
                        aria-label={`Editar ${product.name}`}
                        startIcon={<EditIcon />}
                        onClick={() => handleSelectProduct(product)}
                        disabled={isSaving}
                        size="small"
                      >
                        Editar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
      <Divider />
    </Stack>
  );
}
