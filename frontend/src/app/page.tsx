import { Container, Typography, Box, Stack } from "@mui/material";
import Button from "@mui/material/Button";
import StorefrontIcon from "@mui/icons-material/Storefront";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import Marketplace from "@/components/Marketplace";

/**
 * Página inicial do REMOPT Marketplace.
 * Exibe o cabeçalho da loja e o catálogo de produtos.
 */
export default function Home() {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 4 }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <StorefrontIcon color="primary" fontSize="large" />
          <Box>
            <Typography variant="h4" component="h1" sx={{ fontWeight: "bold" }}>
              REMOPT Marketplace
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Catálogo de produtos disponíveis
            </Typography>
          </Box>
        </Stack>
        <Button
          href="/admin"
          startIcon={<AdminPanelSettingsIcon />}
          variant="outlined"
        >
          Administração
        </Button>
      </Stack>

      <Marketplace />
    </Container>
  );
}
