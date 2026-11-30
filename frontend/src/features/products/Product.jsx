import React, { useState } from "react";
import { Plus } from "lucide-react";

import useProducts from "./hooks/useProducts";
import ProductToolbar from "./components/ProductToolbar";
import ProductTable from "./components/ProductTable";
import ProductForm from "./components/ProductForm";

import { createEmptyProductForm } from "./utils/productUtils";
import { getStoredUser } from "../../services/api";

export default function Products() {
  const user = getStoredUser();
  const isOwner = user?.role === "owner";

  const {
    filteredProducts,
    categories,
    loading,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    loadProducts,
    saveProduct,
    deleteProduct,
  } = useProducts();

  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(createEmptyProductForm);

  const openAddModal = () => {
    if (!isOwner) return;
    setEditingProduct(null);
    setForm(createEmptyProductForm());
    setShowModal(true);
  };

  const openEditModal = (product) => {
    if (!isOwner) return;
    setEditingProduct(product);

    setForm({
      name: product.name || "",
      sku: product.sku || "",
      category: product.category || "",
      selling_price: product.selling_price ?? "",
      purchase_price: product.purchase_price ?? "",
      gst: product.gst ?? 18,
      stock: product.stock ?? "",
      low_stock_limit: product.low_stock_limit ?? 5,
    });

    setShowModal(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const saved = await saveProduct(form, editingProduct);

    if (saved) {
      setShowModal(false);
      setEditingProduct(null);
      setForm(createEmptyProductForm());
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p>
            {isOwner
              ? "Manage products, pricing and inventory levels."
              : "View available products, selling prices, and stock levels."}
          </p>
        </div>

        {isOwner && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAddModal}
          >
            <Plus size={18} />
            Add Product
          </button>
        )}
      </div>

      <ProductToolbar
        search={search}
        onSearchChange={setSearch}
        categoryFilter={categoryFilter}
        onCategoryChange={setCategoryFilter}
        categories={categories}
        onRefresh={loadProducts}
        loading={loading}
      />

      <ProductTable
        products={filteredProducts}
        loading={loading}
        isOwner={isOwner}
        onEdit={openEditModal}
        onDelete={deleteProduct}
      />

      {isOwner && (
        <ProductForm
          open={showModal}
          editingProduct={editingProduct}
          form={form}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
