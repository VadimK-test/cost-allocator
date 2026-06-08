from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import products, suppliers, cost_categories, purchases, rules, calculations

app = FastAPI(title="Cost Allocator MVP")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(suppliers.router)
app.include_router(cost_categories.router)
app.include_router(purchases.router)
app.include_router(rules.router)
app.include_router(calculations.router)

@app.get("/health")
async def health():
    return {"status": "ok"}