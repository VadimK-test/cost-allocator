import { useState, useEffect, useCallback } from "react";
import type { AllocationRule, RuleForm, Product, CostCategory } from "../api/apiClient";
import { rulesApi, productsApi, categoriesApi } from "../api/apiClient";

const DRIVER_LABELS: Record<string, string> = {
  EQUAL: "Равномерно",
  FIXED_SHARE: "Фиксированные доли",
};

const PURCHASE_TYPE_LABELS: Record<string, string> = {
  LICENSE: "Лицензия",
  EQUIPMENT: "Оборудование",
  MAINTENANCE: "Техподдержка",
};

const EMPTY_FORM: RuleForm = {
  name: "",
  driver_type: "EQUAL",
  cost_category_id: null,
  purchase_type: null,
  is_active: true,
  targets: [],
};

export default function RulesPage() {
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CostCategory[]>([]);
  const [form, setForm] = useState<RuleForm>({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [rRes, pRes, cRes] = await Promise.all([
      rulesApi.list(),
      productsApi.list(),
      categoriesApi.list(),
    ]);
    setRules(rRes.data);
    setProducts(pRes.data);
    setCategories(cRes.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Добавить продукт в targets
  const addTarget = () => {
    if (products.length === 0) return;
    setForm({
      ...form,
      targets: [
        ...form.targets,
        { product_id: products[0].id, share_percent: null },
      ],
    });
  };

  // Обновить target
  const updateTarget = (idx: number, field: string, value: string | number | null) => {
    const updated = [...form.targets];
    updated[idx] = { ...updated[idx], [field]: value };
    setForm({ ...form, targets: updated });
  };

  // Удалить target
  const removeTarget = (idx: number) => {
    setForm({
      ...form,
      targets: form.targets.filter((_, i) => i !== idx),
    });
  };

  // Сохранить правило
  const save = async () => {
    if (!form.name.trim()) {
        alert("Введите название правила");
        return;
    }
    if (form.targets.length === 0) {
        alert("Добавьте хотя бы один продукт-получатель");
        return;
    }
    if (form.driver_type === "FIXED_SHARE") {
        const total = form.targets.reduce(
        (sum, t) => sum + (t.share_percent || 0),
        0
        );
        if (Math.abs(total - 100) > 0.01) {
        alert(`Сумма долей должна быть 100%, сейчас ${total}%`);
        return;
        }
    }

    if (editingId) {
      await rulesApi.update(editingId, form);
    } else {
      await rulesApi.create(form);
    }
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
    await load();
  };

  // Редактировать существующее
  const edit = (rule: AllocationRule) => {
    setForm({
      name: rule.name,
      driver_type: rule.driver_type,
      cost_category_id: rule.cost_category_id,
      purchase_type: rule.purchase_type,
      is_active: rule.is_active,
      targets: rule.targets.map((t) => ({
        product_id: t.product_id,
        share_percent: t.share_percent,
      })),
    });
    setEditingId(rule.id);
  };

  // Отмена редактирования
  const cancel = () => {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
  };

  // Удалить
  const remove = async (id: string) => {
    if (!confirm("Удалить правило?")) return;
    await rulesApi.delete(id);
    await load();
  };

  // Сумма долей (для FIXED_SHARE)
  const totalShare = form.targets.reduce(
    (sum, t) => sum + (t.share_percent || 0),
    0
  );

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Правила аллокации</h1>

      {/* Форма правила */}
      <div className="bg-white border rounded p-4 space-y-4">
        <h2 className="font-semibold text-lg">
          {editingId ? "Редактирование правила" : "Новое правило"}
        </h2>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Название</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border rounded px-3 py-2"
              placeholder="Например: Лицензии на все продукты"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Драйвер</label>
            <select
              value={form.driver_type}
              onChange={(e) => setForm({ ...form, driver_type: e.target.value })}
              className="w-full border rounded px-3 py-2"
            >
              <option value="EQUAL">Равномерно</option>
              <option value="FIXED_SHARE">Фиксированные доли</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Активно</label>
            <select
              value={form.is_active ? "true" : "false"}
              onChange={(e) =>
                setForm({ ...form, is_active: e.target.value === "true" })
              }
              className="w-full border rounded px-3 py-2"
            >
              <option value="true">Да</option>
              <option value="false">Нет</option>
            </select>
          </div>
        </div>

        {/* Фильтры правила */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">
              Категория затрат <span className="text-gray-400">(пусто = все)</span>
            </label>
            <select
              value={form.cost_category_id || ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  cost_category_id: e.target.value || null,
                })
              }
              className="w-full border rounded px-3 py-2"
            >
              <option value="">— Все категории —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">
              Тип закупки <span className="text-gray-400">(пусто = все)</span>
            </label>
            <select
              value={form.purchase_type || ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  purchase_type: e.target.value || null,
                })
              }
              className="w-full border rounded px-3 py-2"
            >
              <option value="">— Все типы —</option>
              {Object.entries(PURCHASE_TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Targets */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              Продукты-получатели ({form.targets.length})
              {form.driver_type === "FIXED_SHARE" && (
                <span
                  className={`ml-2 ${
                    totalShare === 100 ? "text-green-600" : "text-red-500"
                  }`}
                >
                  Сумма долей: {totalShare}%
                </span>
              )}
            </span>
            <button
              onClick={addTarget}
              className="text-blue-600 hover:text-blue-800 text-sm"
            >
              + Добавить продукт
            </button>
          </div>

          {form.targets.length === 0 && (
            <p className="text-gray-400 text-sm py-2">
              Добавьте хотя бы один продукт-получатель
            </p>
          )}

          {form.targets.map((t, idx) => (
            <div key={idx} className="flex gap-2 items-center mb-2">
              <select
                value={t.product_id}
                onChange={(e) => updateTarget(idx, "product_id", e.target.value)}
                className="flex-1 border rounded px-3 py-2"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>

              {form.driver_type === "FIXED_SHARE" && (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={t.share_percent ?? ""}
                    onChange={(e) =>
                      updateTarget(idx, "share_percent", e.target.value ? parseFloat(e.target.value) : null)
                    }
                    className="w-20 border rounded px-3 py-2 text-right"
                    placeholder="%"
                  />
                  <span className="text-gray-500 text-sm">%</span>
                </div>
              )}

              <button
                onClick={() => removeTarget(idx)}
                className="text-red-500 hover:text-red-700 text-sm px-2"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {/* Кнопки */}
        <div className="flex gap-2">
          <button
            onClick={save}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            {editingId ? "Сохранить изменения" : "Создать правило"}
          </button>
          {editingId && (
            <button
              onClick={cancel}
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded hover:bg-gray-200"
            >
              Отмена
            </button>
          )}
        </div>
      </div>

      {/* Список правил */}
      <div className="space-y-2">
        <h2 className="font-semibold text-lg">Существующие правила</h2>
        {rules.length === 0 && (
          <p className="text-gray-400">Правил пока нет. Создайте первое.</p>
        )}
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="bg-white border rounded p-4 flex items-start justify-between hover:shadow-sm"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{rule.name}</span>
                {!rule.is_active && (
                  <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded">
                    Неактивно
                  </span>
                )}
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                  {DRIVER_LABELS[rule.driver_type] || rule.driver_type}
                </span>
              </div>
              <div className="text-sm text-gray-500">
                {rule.cost_category_id
                  ? `Категория: ${categories.find((c) => c.id === rule.cost_category_id)?.name || rule.cost_category_id.slice(0, 8)}`
                  : "Все категории"}
                {" · "}
                {rule.purchase_type
                  ? PURCHASE_TYPE_LABELS[rule.purchase_type] || rule.purchase_type
                  : "Все типы"}
                {" → "}
                {rule.targets.length} продукт(ов)
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => edit(rule)}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Ред.
              </button>
              <button
                onClick={() => remove(rule.id)}
                className="text-red-500 hover:text-red-700 text-sm"
              >
                Удалить
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}