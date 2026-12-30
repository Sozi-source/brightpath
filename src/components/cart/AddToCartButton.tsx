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
  compact?: boolean;
  variant?: "button" | "link";
}

export function AddToCartButton({
  projectId,
  title,
  priceKes,
  materialType,
  disabled = false,
  className = "",
  compact = false,
  variant = "button",
}: AddToCartButtonProps) {
  const { addItem, isInCart, setIsOpen } = useCart();
  const added = isInCart(projectId);

  if (disabled) return null;

  if (variant === "link") {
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
        className={`inline-flex items-center justify-center gap-1 rounded-md py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
          added
            ? "bg-amber-50 text-amber-800 hover:bg-amber-100"
            : "text-indigo-700 hover:bg-indigo-50/70 hover:text-indigo-800"
        } ${className}`}
      >
        {added ? (
          <>
            <Check className="h-3 w-3 shrink-0" />
            <span>In cart · Open</span>
          </>
        ) : (
          <span>+ Add to cart</span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-label={added ? "Open cart" : "Add to cart"}
      title={added ? "Open cart" : "Add to cart"}
      onClick={() => {
        if (added) {
          setIsOpen(true);
        } else {
          addItem({ id: projectId, title, price_kes: priceKes, material_type: materialType });
        }
      }}
      className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-lg border font-semibold transition-colors cursor-pointer ${
        compact ? "p-0 text-[11px]" : "gap-1.5 px-3 py-2 text-xs"
      } ${
        added
          ? "border-[#F5A000] bg-[#F5A000] text-[#092B68] hover:bg-amber-400"
          : "border-slate-300 bg-white text-slate-700 hover:border-[#092B68] hover:bg-slate-50 hover:text-[#092B68]"
      } ${className || (compact ? "h-7 w-7" : "")}`}
    >
      {added ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#092B68]" />
          {!compact && <span>In Cart</span>}
        </>
      ) : (
        <>
          <ShoppingCart className="h-3.5 w-3.5" />
          {!compact && <span>Add to Cart</span>}
        </>
      )}
    </button>
  );
}
