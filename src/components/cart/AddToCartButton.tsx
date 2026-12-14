"use client";

import { ShoppingCart, Check } from "lucide-react";
import { useCart } from "./CartProvider";

interface AddToCartButtonProps {
  projectId: string;
  title: string;
  priceKes: number;
  materialType?: string | null;
  disabled?: boolean;
  className?: string;
}

export function AddToCartButton({
  projectId,
  title,
  priceKes,
  materialType,
  disabled = false,
  className = "",
}: AddToCartButtonProps) {
  const { addItem, isInCart, setIsOpen } = useCart();
  const added = isInCart(projectId);

  if (disabled) return null;

  return (
    <button
      type="button"
      onClick={() => {
        if (added) {
          setIsOpen(true);
        } else {
          addItem({ id: projectId, title, price_kes: priceKes, material_type: materialType });
        }
      }}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
        added
          ? "border-[#F5A000] bg-[#F5A000] text-[#092B68] hover:bg-amber-400"
          : "border-slate-300 bg-white text-slate-700 hover:border-[#092B68] hover:bg-slate-50 hover:text-[#092B68]"
      } ${className}`}
    >
      {added ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#092B68]" />
          <span>In Cart</span>
        </>
      ) : (
        <>
          <ShoppingCart className="h-3.5 w-3.5" />
          <span>Add to Cart</span>
        </>
      )}
    </button>
  );
}
