import { Box, Button, Container, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import AdminProducts from "@/components/AdminProducts";

/** Página de administração simples para gerenciar produtos do catálogo. */
export default function AdminPage() {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 4 }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <AdminPanelSettingsIcon color="primary" fontSize="large" />
          <Box>
            <Typography variant="h4" component="h1" sx={{ fontWeight: "bold" }}>
              Administração de produtos
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Cadastre produtos e atualize preços e estoque do catálogo.
            </Typography>
          </Box>
        </Stack>
        <Button href="/" startIcon={<ArrowBackIcon />}>
          Voltar à loja
        </Button>
      </Stack>

      <AdminProducts />
    </Container>
  );
}
