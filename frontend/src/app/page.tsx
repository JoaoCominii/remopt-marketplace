import { Container, Typography, Box, Stack } from "@mui/material";
import StorefrontIcon from "@mui/icons-material/Storefront";
import Marketplace from "@/components/Marketplace";

/**
 * Página inicial do REMOPT Marketplace.
 * Exibe o cabeçalho da loja e o catálogo de produtos.
 */
export default function Home() {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 4 }}>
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

      <Marketplace />
    </Container>
  );
}
