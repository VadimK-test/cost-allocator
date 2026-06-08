import { useState, useEffect, useCallback } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef } from "ag-grid-community";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";
import type { Product } from "../api/apiClient";
import { productsApi } from "../api/apiClient";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const load = useCallback(async () => {
    const { data } = await productsApi.list();
    setProducts(data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!name.trim()) return;
    await productsApi.create({ name: name.trim(), description: description.trim() || undefined });
    setName("");
    setDescription("");
    await load();
  };

  const remove = async (id: string) => {
    if (!confirm("Удалить продукт?")) return;
    await productsApi.delete(id);
    await load();
  };

  const columnDefs: ColDef<Product>[] = [
    {
      headerName: "Название",
      field: "name",
      flex: 2,
      filter: true,
    },
    {
      headerName: "Описание",
      field: "description",
      flex: 3,
    },
    {
      headerName: "",
      width: 100,
      cellRenderer: (params: any) => (
        <button
          onClick={() => remove(params.data.id)}
          className="text-red-500 hover:text-red-700 text-xs"
        >
          Удалить
        </button>
      ),
    },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Продукты</h1>

      {/* Форма добавления */}
      <div className="flex gap-2 items-end bg-white border rounded p-4">
        <div className="flex-1">
          <label className="block text-sm text-gray-600 mb-1">Название</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border rounded px-3 py-2"
            placeholder="Введите название продукта"
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
        </div>
        <div className="flex-[2]">
          <label className="block text-sm text-gray-600 mb-1">Описание</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border rounded px-3 py-2"
            placeholder="Опционально"
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
        </div>
        <button
          onClick={add}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 whitespace-nowrap"
        >
          Добавить
        </button>
      </div>

      {/* Таблица */}
      <div className="ag-theme-alpine" style={{ height: 400 }}>
        <AgGridReact
          rowData={products}
          columnDefs={columnDefs}
          domLayout="autoHeight"
        />
      </div>
    </div>
  );
}