"use client";

interface DeleteProductButtonProps {
  productId: string;
}

export function DeleteProductButton({ productId }: DeleteProductButtonProps) {
  return (
    <form action="/api/admin/products" method="post" className="inline">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="action" value="delete" />
      <button
        type="submit"
        onClick={(e) => {
          if (!confirm("Delete this product?")) {
            e.preventDefault();
          }
        }}
        className="text-sm font-medium text-red-600 hover:underline"
      >
        Delete
      </button>
    </form>
  );
}