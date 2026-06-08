import axios from "axios";

export const api = axios.create({ baseURL: "http://localhost:8000" });

export interface Product {
  id: string; name: string; description: string | null;
}
export interface Supplier {
  id: string; name: string;
}
export interface CostCategory {
  id: string; name: string; parent_id: string | null;
}
export interface Purchase {
  id: string;
  supplier: Supplier;
  cost_category: CostCategory;
  purchase_type: string;
  description: string | null;
  amount: number;
  currency: string;
  purchase_date: string;
  created_at: string;
}
export interface PurchaseForm {
  supplier_id: string; cost_category_id: string; purchase_type: string;
  description: string; amount: number; currency: string; purchase_date: string;
}
export interface RuleTarget {
  product_id: string; share_percent: number | null;
}
export interface AllocationRule {
  id: string; name: string; driver_type: string;
  cost_category_id: string | null; purchase_type: string | null;
  is_active: boolean;
  targets: { id: string; product_id: string; share_percent: number | null }[];
  created_at: string;
}
export interface RuleForm {
  name: string; driver_type: string; cost_category_id: string | null;
  purchase_type: string | null; is_active: boolean; targets: RuleTarget[];
}
export interface CalculationRun {
  id: string; period_start: string; period_end: string;
  status: string; unallocated_count: number | null;
  error_message: string | null; created_at: string;
}
export interface CalculationSummary {
  calculation_run_id: string; period_start: string; period_end: string;
  total_source: number; total_allocated: number;
  unallocated_count: number;
  by_product: { product_id: string; product_name: string; total_allocated: number }[];
}
export interface DetailRow {
  allocated_cost_id: string; product_name: string; product_id: string;
  purchase_desc: string | null; purchase_type: string; purchase_date: string;
  purchase_amount: number; rule_name: string;
  allocated_amount: number; allocation_percent: number;
}

export const productsApi = {
  list: () => api.get<Product[]>("/products/"),
  create: (data: { name: string; description?: string }) => api.post<Product>("/products/", data),
  delete: (id: string) => api.delete(`/products/${id}`),
};
export const suppliersApi = {
  list: () => api.get<Supplier[]>("/suppliers/"),
  create: (data: { name: string }) => api.post<Supplier>("/suppliers/", data),
  delete: (id: string) => api.delete(`/suppliers/${id}`),
};
export const categoriesApi = {
  list: () => api.get<CostCategory[]>("/cost-categories/"),
  create: (data: { name: string }) => api.post<CostCategory>("/cost-categories/", data),
  delete: (id: string) => api.delete(`/cost-categories/${id}`),
};
export const purchasesApi = {
  list: () => api.get<Purchase[]>("/purchases/"),
  create: (data: PurchaseForm) => api.post<Purchase>("/purchases/", data),
  delete: (id: string) => api.delete(`/purchases/${id}`),
};
export const rulesApi = {
  list: () => api.get<AllocationRule[]>("/rules/"),
  create: (data: RuleForm) => api.post<AllocationRule>("/rules/", data),
  update: (id: string, data: RuleForm) => api.put<AllocationRule>(`/rules/${id}`, data),
  delete: (id: string) => api.delete(`/rules/${id}`),
};
export const calcApi = {
  list: () => api.get<CalculationRun[]>("/calculations/"),
  run: (period_start: string, period_end: string) =>
    api.post<CalculationRun>("/calculations/run", { period_start, period_end }),
  summary: (runId: string) => api.get<CalculationSummary>(`/calculations/${runId}/summary`),
  details: (runId: string) => api.get<DetailRow[]>(`/calculations/${runId}/details`),
  exportUrl: (runId: string) => `http://localhost:8000/calculations/${runId}/export`,
};