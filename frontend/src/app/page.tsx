import { Container, Typography, Box, Paper, Stack } from "@mui/material";
import StorefrontIcon from "@mui/icons-material/Storefront";

export default function Home() {
  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Paper elevation={2} sx={{ p: 4, borderRadius: 2 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 2 }}>
          <StorefrontIcon color="primary" fontSize="large" />
          <Typography variant="h4" component="h1" sx={{ fontWeight: "bold" }}>
            REMOPT Marketplace
          </Typography>
        </Stack>
        <Box>
          <Typography variant="body1" color="text.secondary">
            Estrutura inicial configurada com Next.js, TypeScript e Material UI.
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
