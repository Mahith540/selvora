"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface BagItem {
  key: string; // productId + variant
  productId: string;
  colour: string | null;
  size: string | null;
  qty: number;
}

interface ShopState {
  wishlist: string[]; // product ids
  bag: BagItem[];
  toggleWishlist: (productId: string) => void;
  addToBag: (item: Omit<BagItem, "key" | "qty">) => void;
  setQty: (key: string, qty: number) => void;
  removeFromBag: (key: string) => void;
  clearBag: () => void;
}

const itemKey = (i: { productId: string; colour: string | null; size: string | null }) =>
  [i.productId, i.colour ?? "", i.size ?? ""].join("|");

/** Wishlist + enquiry bag, persisted in localStorage. No login required. */
export const useShop = create<ShopState>()(
  persist(
    (set) => ({
      wishlist: [],
      bag: [],
      toggleWishlist: (id) =>
        set((s) => ({ wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [id, ...s.wishlist] })),
      addToBag: (item) =>
        set((s) => {
          const key = itemKey(item);
          const existing = s.bag.find((b) => b.key === key);
          return existing
            ? { bag: s.bag.map((b) => (b.key === key ? { ...b, qty: Math.min(b.qty + 1, 10) } : b)) }
            : { bag: [...s.bag, { ...item, key, qty: 1 }] };
        }),
      setQty: (key, qty) => set((s) => ({ bag: s.bag.map((b) => (b.key === key ? { ...b, qty: Math.max(1, Math.min(qty, 10)) } : b)) })),
      removeFromBag: (key) => set((s) => ({ bag: s.bag.filter((b) => b.key !== key) })),
      clearBag: () => set({ bag: [] }),
    }),
    { name: "selvora-shop", version: 1 },
  ),
);

/** True after the persisted store has rehydrated — avoids SSR/client count mismatches. */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useShop.persist.onFinishHydration(cb),
    () => useShop.persist.hasHydrated(),
    () => false,
  );
}
