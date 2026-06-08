import { useState, useEffect, useCallback } from "react";
import type { CalculationRun, CalculationSummary, DetailRow, Product } from "../api/apiClient";
import { calcApi, productsApi } from "../api/apiClient";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from "recharts";

const COLORS = [
  "#2563eb", "#7c3aed", "#db2777", "#ea580c",
  "#16a34a", "#0891b2", "#ca8a04", "#dc2626",
];

const PURCHASE_TYPE_LABELS: Record<string, string> = {
  LICENSE: "Лицензия",
  EQUIPMENT: "Оборудование",
  MAINTENANCE: "Техподдержка",
};

export default function DashboardPage() {
  const [runs, setRuns] = useState<CalculationRun[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [summary, setSummary] = useState<CalculationSummary | null>(null);
  const [details, setDetails] = useState<DetailRow[]>([]);
  const [viewMode, setViewMode] = useState<"summary" | "details">("summary");
  const [loading, setLoading] = useState(false);
  const [productFilter, setProductFilter] = useState<string>("");

  const loadRuns = useCallback(async () => {
    const { data } = await calcApi.list();
    setRuns(data);
  }, []);

  const loadProducts = useCallback(async () => {
    const { data } = await productsApi.list();
    setProducts(data);
  }, []);

  useEffect(() => {
    loadRuns();
    loadProducts();
  }, [loadRuns, loadProducts]);

  const loadData = async (runId: string) => {
    setLoading(true);
    setSelectedRunId(runId);
    const [sumRes, detRes] = await Promise.all([
      calcApi.summary(runId),
      calcApi.details(runId),
    ]);
    setSummary(sumRes.data);
    setDetails(detRes.data);
    setLoading(false);
  };

  const runCalculation = async () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10);
    const end = now.toISOString().slice(0, 10);
    setLoading(true);
    const { data } = await calcApi.run(start, end);
    await loadRuns();
    await loadData(data.id);
  };

  const getProductName = (id: string) =>
    products.find((p) => p.id === id)?.name || id.slice(0, 8) + "...";

  // Данные для графиков
  const chartData =
    summary?.by_product.map((p) => ({
      name: p.product_name,
      total: Number(p.total_allocated),
    })) ?? [];

  // Детализация с фильтром
  const filteredDetails =
    productFilter
      ? details.filter((d) => d.product_id === productFilter)
      : details;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Шапка */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Распределение затрат</h1>
        <div className="flex gap-2">
          {selectedRunId && (
            <a
              href={calcApi.exportUrl(selectedRunId)}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 text-sm"
            >
              📥 Экспорт Excel
            </a>
          )}
          <button
            onClick={runCalculation}
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            {loading ? "Считаем..." : "⟳ Запустить расчёт"}
          </button>
        </div>
      </div>

      {/* История запусков */}
      <div className="flex gap-2 flex-wrap">
        {runs.map((run) => (
          <button
            key={run.id}
            onClick={() => loadData(run.id)}
            className={`px-3 py-1.5 rounded text-sm border transition-colors ${
              selectedRunId === run.id
                ? "bg-blue-100 border-blue-400 font-medium"
                : "bg-white hover:bg-gray-50 border-gray-200"
            }`}
          >
            {run.period_start} → {run.period_end}
            <span
              className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                run.status === "COMPLETED"
                  ? "bg-green-100 text-green-700"
                  : run.status === "FAILED"
                  ? "bg-red-100 text-red-700"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {run.status === "COMPLETED" ? "Готов" : run.status}
            </span>
          </button>
        ))}
        {runs.length === 0 && (
          <p className="text-gray-400 text-sm">Нет запусков. Нажмите «Запустить расчёт».</p>
        )}
      </div>

      {loading && (
        <div className="text-center py-12 text-gray-400">Загрузка...</div>
      )}

      {summary && !loading && (
        <>
          {/* KPI-карточки */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border rounded-lg p-4">
              <div className="text-xs text-gray-500 uppercase tracking-wide">
                Исходная сумма
              </div>
              <div className="text-xl font-bold mt-1">
                {Number(summary.total_source).toLocaleString("ru-RU")} ₽
              </div>
            </div>
            <div className="bg-white border rounded-lg p-4">
              <div className="text-xs text-gray-500 uppercase tracking-wide">
                Распределено
              </div>
              <div className="text-xl font-bold mt-1 text-blue-600">
                {Number(summary.total_allocated).toLocaleString("ru-RU")} ₽
              </div>
            </div>
            <div className="bg-white border rounded-lg p-4">
              <div className="text-xs text-gray-500 uppercase tracking-wide">
                Нераспределено закупок
              </div>
              <div
                className={`text-xl font-bold mt-1 ${
                  summary.unallocated_count > 0
                    ? "text-red-500"
                    : "text-green-500"
                }`}
              >
                {summary.unallocated_count}
              </div>
            </div>
            <div className="bg-white border rounded-lg p-4">
              <div className="text-xs text-gray-500 uppercase tracking-wide">
                Продуктов
              </div>
              <div className="text-xl font-bold mt-1">
                {summary.by_product.length}
              </div>
            </div>
          </div>

          {/* Графики */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Bar chart */}
            <div className="bg-white border rounded-lg p-4">
              <h2 className="font-semibold mb-3 text-sm text-gray-700">
                Распределение по продуктам
              </h2>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                      angle={-20}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v: number) =>
                        `${v.toLocaleString("ru-RU")} ₽`
                      }
                    />
                    <Bar dataKey="total" name="Сумма" radius={[4, 4, 0, 0]}>
                      {chartData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-gray-400 text-center py-12">Нет данных</div>
              )}
            </div>

            {/* Pie chart */}
            <div className="bg-white border rounded-lg p-4">
              <h2 className="font-semibold mb-3 text-sm text-gray-700">
                Доли продуктов
              </h2>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="total"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                      labelLine={{ strokeWidth: 1 }}
                    >
                      {chartData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) =>
                        `${v.toLocaleString("ru-RU")} ₽`
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-gray-400 text-center py-12">Нет данных</div>
              )}
            </div>
          </div>

          {/* Переключатель: Сводка / Детализация */}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
            <button
              onClick={() => setViewMode("summary")}
              className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                viewMode === "summary"
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Сводка по продуктам
            </button>
            <button
              onClick={() => setViewMode("details")}
              className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                viewMode === "details"
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Детализация
            </button>
          </div>

          {/* Таблица: Сводка */}
          {viewMode === "summary" && (
            <div className="bg-white border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="p-3 text-left font-medium text-gray-600">
                      Продукт
                    </th>
                    <th className="p-3 text-right font-medium text-gray-600">
                      Сумма
                    </th>
                    <th className="p-3 text-right font-medium text-gray-600">
                      Доля
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {summary.by_product.map((p) => {
                    const share =
                      Number(summary.total_allocated) > 0
                        ? (
                            (Number(p.total_allocated) /
                              Number(summary.total_allocated)) *
                            100
                          ).toFixed(1)
                        : "0";
                    return (
                      <tr
                        key={p.product_id}
                        className="border-t hover:bg-blue-50 cursor-pointer transition-colors"
                        onClick={() => {
                          setProductFilter(p.product_id);
                          setViewMode("details");
                        }}
                        title="Нажмите для детализации"
                      >
                        <td className="p-3 font-medium">{p.product_name}</td>
                        <td className="p-3 text-right font-mono">
                          {Number(p.total_allocated).toLocaleString("ru-RU")} ₽
                        </td>
                        <td className="p-3 text-right">{share}%</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t bg-gray-50 font-semibold">
                    <td className="p-3">ИТОГО</td>
                    <td className="p-3 text-right font-mono">
                      {Number(summary.total_allocated).toLocaleString("ru-RU")} ₽
                    </td>
                    <td className="p-3 text-right">100%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Таблица: Детализация */}
          {viewMode === "details" && (
            <div className="space-y-3">
              {/* Фильтр по продукту */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Фильтр по продукту:</span>
                <select
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                  className="border rounded px-3 py-1.5 text-sm"
                >
                  <option value="">— Все продукты —</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {productFilter && (
                  <button
                    onClick={() => setProductFilter("")}
                    className="text-xs text-blue-600 hover:text-blue-800"
                  >
                    Сбросить
                  </button>
                )}
                <span className="text-sm text-gray-400 ml-auto">
                  {filteredDetails.length} строк
                </span>
              </div>

              <div className="bg-white border rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b">
                        <th className="p-3 text-left font-medium text-gray-600">
                          Продукт
                        </th>
                        <th className="p-3 text-left font-medium text-gray-600">
                          Закупка
                        </th>
                        <th className="p-3 text-left font-medium text-gray-600">
                          Дата
                        </th>
                        <th className="p-3 text-left font-medium text-gray-600">
                          Тип
                        </th>
                        <th className="p-3 text-right font-medium text-gray-600">
                          Сумма закупки
                        </th>
                        <th className="p-3 text-left font-medium text-gray-600">
                          Правило
                        </th>
                        <th className="p-3 text-right font-medium text-gray-600">
                          Аллоцировано
                        </th>
                        <th className="p-3 text-right font-medium text-gray-600">
                          Доля
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDetails.map((d) => (
                        <tr
                          key={d.allocated_cost_id}
                          className="border-t hover:bg-gray-50"
                        >
                          <td className="p-3 font-medium">{d.product_name}</td>
                          <td className="p-3 max-w-xs truncate">
                            {d.purchase_desc || "—"}
                          </td>
                          <td className="p-3">{d.purchase_date}</td>
                          <td className="p-3">
                            <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                              {PURCHASE_TYPE_LABELS[d.purchase_type] ||
                                d.purchase_type}
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono">
                            {Number(d.purchase_amount).toLocaleString("ru-RU")} ₽
                          </td>
                          <td className="p-3 text-xs text-gray-600 max-w-[150px] truncate">
                            {d.rule_name}
                          </td>
                          <td className="p-3 text-right font-mono font-medium">
                            {Number(d.allocated_amount).toLocaleString("ru-RU")} ₽
                          </td>
                          <td className="p-3 text-right">
                            {d.allocation_percent.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                      {filteredDetails.length === 0 && (
                        <tr>
                          <td colSpan={8} className="p-6 text-center text-gray-400">
                            Нет данных
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}