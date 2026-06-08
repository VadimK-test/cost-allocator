import { useState, useEffect, useCallback } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef } from "ag-grid-community";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";
import type { Purchase, Supplier, CostCategory } from "../api/apiClient";
import { purchasesApi, suppliersApi, categoriesApi } from "../api/apiClient";

const PURCHASE_TYPES = [
  { value: "LICENSE", label: "Лицензия" },
  { value: "EQUIPMENT", label: "Оборудование" },
  { value: "MAINTENANCE", label: "Техподдержка" },
];

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [categories, setCategories] = useState<CostCategory[]>([]);

  // Поля формы
  const [supplierId, setSupplierId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [purchaseType, setPurchaseType] = useState("LICENSE");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const load = useCallback(async () => {
    const [pRes, sRes, cRes] = await Promise.all([
      purchasesApi.list(),
      suppliersApi.list(),
      categoriesApi.list(),
    ]);
    setPurchases(pRes.data);
    setSuppliers(sRes.data);
    setCategories(cRes.data);
    // Автовыбор первого поставщика/категории если список не пуст
    if (sRes.data.length > 0 && !supplierId) setSupplierId(sRes.data[0].id);
    if (cRes.data.length > 0 && !categoryId) setCategoryId(cRes.data[0].id);
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!supplierId || !categoryId || !amount) return;
    await purchasesApi.create({
      supplier_id: supplierId,
      cost_category_id: categoryId,
      purchase_type: purchaseType,
      description: description.trim() || "",
      amount: parseFloat(amount),
      currency: "RUB",
      purchase_date: purchaseDate,
    });
    setDescription("");
    setAmount("");
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    await load();
  };

  const remove = async (id: string) => {
    if (!confirm("Удалить закупку?")) return;
    await purchasesApi.delete(id);
    await load();
  };

  const columnDefs: ColDef<Purchase>[] = [
    {
      headerName: "Дата",
      field: "purchase_date",
      width: 120,
      sort: "desc",
      valueFormatter: (p) => p.value,
    },
    {
      headerName: "Поставщик",
      field: "supplier.name",
      flex: 2,
      filter: true,
    },
    {
      headerName: "Категория",
      field: "cost_category.name",
      flex: 2,
    },
    {
      headerName: "Тип",
      field: "purchase_type",
      width: 130,
      valueFormatter: (p) =>
        PURCHASE_TYPES.find((t) => t.value === p.value)?.label || p.value,
    },
    {
      headerName: "Сумма",
      field: "amount",
      width: 140,
      valueFormatter: (p) =>
        Number(p.value).toLocaleString("ru-RU") + " ₽",
      cellClass: "text-right font-mono",
    },
    {
      headerName: "Описание",
      field: "description",
      flex: 2,
    },
    {
      headerName: "",
      width: 80,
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
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Закупки</h1>

      {/* Форма */}
      <div className="bg-white border rounded p-4 grid grid-cols-6 gap-3 items-end">
        <div>
          <label className="block text-sm text-gray-600 mb-1">Поставщик</label>
          <select
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="w-full border rounded px-3 py-2"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Категория</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full border rounded px-3 py-2"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Тип</label>
          <select
            value={purchaseType}
            onChange={(e) => setPurchaseType(e.target.value)}
            className="w-full border rounded px-3 py-2"
          >
            {PURCHASE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Сумма, ₽</label>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full border rounded px-3 py-2"
            placeholder="150000"
            type="number"
            min="0"
            step="0.01"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Дата</label>
          <input
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="w-full border rounded px-3 py-2"
            type="date"
          />
        </div>
        <div className="flex items-end">
          <button
            onClick={add}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 w-full"
          >
            Добавить
          </button>
        </div>
      </div>

      {/* Поле описания — отдельная строка */}
      <div className="bg-white border rounded p-4">
        <label className="block text-sm text-gray-600 mb-1">Описание закупки</label>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full border rounded px-3 py-2"
          placeholder="Например: Годовые лицензии MS SQL Server Standard"
        />
      </div>

      {/* Таблица */}
      <div className="ag-theme-alpine" style={{ height: 450 }}>
        <AgGridReact
          rowData={purchases}
          columnDefs={columnDefs}
          domLayout="autoHeight"
        />
      </div>
    </div>
  );
}