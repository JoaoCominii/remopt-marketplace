"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Product } from "@/types/product";
import { getPriceCents } from "@/utils/formatters";

/** Produto e quantidade mantidos no estado do carrinho. */
export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalCents: number;
  addItem: (product: Product, quantity: number) => void;
  updateItemQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const CART_STORAGE_KEY = "remopt-marketplace:cart";

/** Recupera apenas itens válidos e ajusta quantidades ao estoque atual conhecido. */
function parseStoredCart(value: string): CartItem[] {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) return [];

  return parsed.flatMap((entry): CartItem[] => {
    if (!entry || typeof entry !== "object") return [];

    const candidate = entry as Partial<CartItem>;
    const product = candidate.product;
    const quantity = candidate.quantity;

    if (
      !product ||
      !Number.isInteger(product.id) ||
      typeof product.name !== "string" ||
      (typeof product.price !== "number" && typeof product.price !== "string") ||
      !Number.isInteger(product.stock) ||
      !Number.isInteger(quantity) ||
      (quantity as number) <= 0 ||
      (product.stock as number) <= 0
    ) {
      return [];
    }

    return [{
      product: product as Product,
      quantity: Math.min(quantity as number, product.stock as number),
    }];
  });
}

/**
 * Disponibiliza o estado e as operações do carrinho para os componentes filhos.
 * As quantidades são limitadas ao estoque e os valores são calculados em centavos.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartHydrated, setIsCartHydrated] = useState(false);

  /** Restaura o carrinho após a montagem para evitar divergência na hidratação do Next.js. */
  useEffect(() => {
    let isActive = true;

    /** Agenda a leitura após o efeito inicial para evitar atualização síncrona em renderização. */
    void Promise.resolve().then(() => {
      if (!isActive) return;

      try {
        const storedCart = window.localStorage.getItem(CART_STORAGE_KEY);
        if (storedCart) setItems(parseStoredCart(storedCart));
      } catch {
        // Se o armazenamento estiver indisponível ou corrompido, inicia um carrinho vazio.
      } finally {
        if (isActive) setIsCartHydrated(true);
      }
    });

    return () => {
      isActive = false;
    };
  }, []);

  /** Persiste alterações somente após restaurar o estado salvo do navegador. */
  useEffect(() => {
    if (!isCartHydrated) return;

    try {
      if (items.length === 0) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } else {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      }
    } catch {
      // O carrinho continua utilizável durante a sessão se o armazenamento falhar.
    }
  }, [isCartHydrated, items]);

  const addItem = useCallback((product: Product, quantity: number) => {
    const stock = Number.isFinite(product.stock)
      ? Math.max(0, Math.floor(product.stock))
      : 0;
    if (stock === 0) return;

    const requestedQuantity = Number.isFinite(quantity) && quantity > 0
      ? Math.floor(quantity)
      : 1;

    setItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) => item.product.id === product.id
      );
      const currentQuantity = existingItem?.quantity ?? 0;
      const nextQuantity = Math.min(stock, currentQuantity + requestedQuantity);
      const updatedItem: CartItem = { product, quantity: nextQuantity };

      if (!existingItem) return [...currentItems, updatedItem];

      return currentItems.map((item) =>
        item.product.id === product.id ? updatedItem : item
      );
    });
  }, []);

  const updateItemQuantity = useCallback(
    (productId: number, quantity: number) => {
      const requestedQuantity = Number.isFinite(quantity)
        ? Math.floor(quantity)
        : 1;

      setItems((currentItems) =>
        currentItems
          .map((item) => {
            if (item.product.id !== productId) return item;

            const stock = Number.isFinite(item.product.stock)
              ? Math.max(0, Math.floor(item.product.stock))
              : 0;
            if (stock === 0) return null;

            return {
              ...item,
              quantity: Math.min(Math.max(1, requestedQuantity), stock),
            };
          })
          .filter((item): item is CartItem => item !== null)
      );
    },
    []
  );

  const removeItem = useCallback((productId: number) => {
    setItems((currentItems) =>
      currentItems.filter((item) => item.product.id !== productId)
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalCents = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total + getPriceCents(item.product.price, item.product.priceCents) * item.quantity,
        0
      ),
    [items]
  );

  const contextValue = useMemo(
    () => ({ items, totalCents, addItem, updateItemQuantity, removeItem, clearCart }),
    [items, totalCents, addItem, updateItemQuantity, removeItem, clearCart]
  );

  return (
    <CartContext.Provider value={contextValue}>{children}</CartContext.Provider>
  );
}

/** Acessa o carrinho e falha cedo caso o provider não esteja configurado. */
export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart deve ser usado dentro de CartProvider.");
  }
  return context;
}
