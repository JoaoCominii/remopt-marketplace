import { fireEvent, render, screen, waitFor, act } from "@testing-library/react";
import { ReactElement } from "react";
import ProductList from "@/components/ProductList";
import Marketplace from "@/components/Marketplace";
import CartPanel from "@/components/CartPanel";
import { CartProvider, useCart } from "@/context/CartContext";
import {
  createOrder,
  fetchOrders,
  fetchProducts,
} from "@/services/api";
import { Product } from "@/types/product";

jest.mock("@/services/api", () => ({
  createOrder: jest.fn(),
  fetchOrders: jest.fn(),
  fetchProducts: jest.fn(),
}));

const bala: Product = {
  id: 11,
  name: "Bala de Goma Unitária",
  price: 0.1,
  priceCents: 10,
  stock: 50,
};

const pacoca: Product = {
  id: 12,
  name: "Paçoca Rolha Unitária",
  price: 0.2,
  priceCents: 20,
  stock: 40,
};

const produtoEsgotado: Product = {
  id: 13,
  name: "Produto sem estoque",
  price: 9.99,
  priceCents: 999,
  stock: 0,
};

const mockedCreateOrder = jest.mocked(createOrder);
const mockedFetchOrders = jest.mocked(fetchOrders);
const mockedFetchProducts = jest.mocked(fetchProducts);

/** Envolve a montagem e a restauração assíncrona do carrinho no ciclo de act do React. */
async function renderWithHydratedCart(ui: ReactElement) {
  let result: ReturnType<typeof render> | undefined;
  await act(async () => {
    result = render(ui);
    await Promise.resolve();
  });
  if (!result) throw new Error("Não foi possível montar o componente de teste.");
  return result;
}

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  mockedFetchProducts.mockResolvedValue([bala, pacoca]);
  mockedFetchOrders.mockResolvedValue([]);
  mockedCreateOrder.mockResolvedValue(undefined);
});

describe("catálogo de produtos", () => {
  it("mostra produto esgotado e impede adicioná-lo ao carrinho", async () => {
    mockedFetchProducts.mockResolvedValue([produtoEsgotado]);
    const onAddToCart = jest.fn();

    render(<ProductList onAddToCart={onAddToCart} />);

    expect(await screen.findByText("Produto sem estoque")).toBeInTheDocument();
    expect(screen.getAllByText("Esgotado")).toHaveLength(2);

    const addButton = screen.getByRole("button", { name: "Esgotado" });
    expect(addButton).toBeDisabled();
    fireEvent.click(addButton);
    expect(onAddToCart).not.toHaveBeenCalled();
  });
});

/** Renderiza o painel dentro do provider e oferece ações controladas para o teste. */
function CartTestHarness() {
  const { addItem, clearCart } = useCart();

  return (
    <>
      <button onClick={() => addItem(bala, 1)}>Adicionar bala de teste</button>
      <button onClick={() => addItem(pacoca, 1)}>Adicionar paçoca de teste</button>
      <button onClick={clearCart}>Limpar carrinho de teste</button>
      <CartPanel isSubmitting={false} onCheckout={jest.fn()} />
    </>
  );
}

describe("carrinho e checkout", () => {
  it("calcula subtotal e total sem erro de ponto flutuante", async () => {
    await renderWithHydratedCart(
      <CartProvider>
        <CartTestHarness />
      </CartProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Adicionar bala de teste" }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar paçoca de teste" }));

    expect(screen.getByText("R$ 0,30")).toBeInTheDocument();
  });

  it("restaura o carrinho após remontar e remove os dados quando ele é limpo", async () => {
    const firstRender = await renderWithHydratedCart(
      <CartProvider>
        <CartTestHarness />
      </CartProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Adicionar bala de teste" }));
    await waitFor(() =>
      expect(window.localStorage.getItem("remopt-marketplace:cart")).toContain(
        "Bala de Goma Unitária"
      )
    );

    firstRender.unmount();
    await renderWithHydratedCart(
      <CartProvider>
        <CartTestHarness />
      </CartProvider>
    );

    expect(await screen.findByText("Bala de Goma Unitária")).toBeInTheDocument();
    expect(screen.getByText("R$ 0,10")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Limpar carrinho de teste" }));
    await waitFor(() =>
      expect(window.localStorage.getItem("remopt-marketplace:cart")).toBeNull()
    );
    expect(screen.getByText("Seu carrinho está vazio.")).toBeInTheDocument();
  });

  it("envia os itens à API e limpa o carrinho após checkout bem-sucedido", async () => {
    mockedFetchProducts.mockResolvedValue([bala]);
    await renderWithHydratedCart(<Marketplace />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Adicionar ao carrinho" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Finalizar compra" }));

    await waitFor(() =>
      expect(mockedCreateOrder).toHaveBeenCalledWith({
        items: [{ productId: bala.id, quantity: 1 }],
      })
    );
    expect(
      await screen.findByText("Compra realizada com sucesso! O estoque foi atualizado.")
    ).toBeInTheDocument();
    expect(await screen.findByText("Seu carrinho está vazio.")).toBeInTheDocument();
    await waitFor(() => expect(mockedFetchOrders).toHaveBeenCalledTimes(2));
  });

  it("preserva o carrinho e mostra a mensagem da API quando o checkout falha", async () => {
    mockedFetchProducts.mockResolvedValue([bala]);
    mockedCreateOrder.mockRejectedValue(
      new Error('Estoque insuficiente para o produto "Bala de Goma Unitária".')
    );
    await renderWithHydratedCart(<Marketplace />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Adicionar ao carrinho" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Finalizar compra" }));

    expect(
      await screen.findByText(
        'Estoque insuficiente para o produto "Bala de Goma Unitária".'
      )
    ).toBeInTheDocument();
    expect(screen.getAllByText("Bala de Goma Unitária")).toHaveLength(2);
    expect(screen.getAllByText("R$ 0,10")).toHaveLength(2);
  });
});
