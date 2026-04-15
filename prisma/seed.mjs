import bcrypt from "bcryptjs";
import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const { PrismaClient } = await import("../src/generated/prisma/client.ts");
const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL || "file:./prisma/dev.db" });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  const passwordHash = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@stockpro.com" },
    update: {},
    create: { name: "Administrador", email: "admin@stockpro.com", passwordHash, role: "admin" },
  });

  const managerHash = await bcrypt.hash("gerente123", 12);
  const manager = await prisma.user.upsert({
    where: { email: "gerente@stockpro.com" },
    update: {},
    create: { name: "Maria Silva", email: "gerente@stockpro.com", passwordHash: managerHash, role: "manager" },
  });
  console.log("Users created");

  const catData = [
    { name: "Eletrônicos", description: "Componentes e dispositivos eletrônicos", color: "#6366f1" },
    { name: "Escritório", description: "Material de escritório e papelaria", color: "#10b981" },
    { name: "Embalagens", description: "Caixas, fitas e materiais de embalagem", color: "#f59e0b" },
    { name: "Limpeza", description: "Produtos de limpeza e higiene", color: "#06b6d4" },
    { name: "Ferramentas", description: "Ferramentas e equipamentos", color: "#ef4444" },
    { name: "Matéria-Prima", description: "Insumos e matérias-primas", color: "#8b5cf6" },
  ];

  const categories = [];
  for (const c of catData) {
    categories.push(await prisma.category.upsert({ where: { name: c.name }, update: {}, create: c }));
  }
  console.log("Categories created");

  const supData = [
    { name: "TechDistribuidora Ltda", email: "contato@techdist.com.br", phone: "(11) 3456-7890", address: "Rua da Tecnologia, 500", city: "São Paulo", state: "SP", country: "Brasil", cnpj: "12345678000190", rating: 5 },
    { name: "PapelMais Comércio", email: "vendas@papelmais.com.br", phone: "(21) 2345-6789", address: "Av. Brasil, 1200", city: "Rio de Janeiro", state: "RJ", country: "Brasil", cnpj: "98765432000101", rating: 4 },
    { name: "EmbalagemExpress", email: "pedidos@embalagemexpress.com.br", phone: "(41) 3456-1234", address: "Rua das Indústrias, 88", city: "Curitiba", state: "PR", country: "Brasil", cnpj: "11223344000155", rating: 4 },
    { name: "LimpaMax Distribuidora", email: "comercial@limpamax.com.br", phone: "(31) 9876-5432", address: "Av. Amazonas, 3500", city: "Belo Horizonte", state: "MG", country: "Brasil", cnpj: "55667788000199", rating: 3 },
    { name: "FerraTool Industrial", email: "vendas@ferratool.com.br", phone: "(51) 3333-4444", address: "Distrito Industrial, Lote 45", city: "Porto Alegre", state: "RS", country: "Brasil", cnpj: "99887766000122", rating: 5 },
    { name: "InsumosBR", email: "contato@insumosbr.com.br", phone: "(62) 4567-8901", address: "Rod. GO-060, Km 12", city: "Goiânia", state: "GO", country: "Brasil", cnpj: "44332211000177", rating: 4, status: "inactive" },
  ];

  const suppliers = [];
  for (const s of supData) {
    suppliers.push(await prisma.supplier.upsert({ where: { cnpj: s.cnpj }, update: {}, create: { ...s, status: s.status || "active" } }));
  }
  console.log("Suppliers created");

  const prodData = [
    { name: 'Monitor LED 24"', sku: "ELE-001", description: "Monitor LED Full HD 24 polegadas", costPrice: 650, unitPrice: 899.9, currentStock: 45, minStock: 10, maxStock: 200, unit: "un", location: "A1-01", categoryId: categories[0].id, supplierId: suppliers[0].id },
    { name: "Teclado Mecânico RGB", sku: "ELE-002", description: "Teclado mecânico com iluminação RGB", costPrice: 180, unitPrice: 279.9, currentStock: 120, minStock: 20, maxStock: 500, unit: "un", location: "A1-02", categoryId: categories[0].id, supplierId: suppliers[0].id },
    { name: "Mouse Wireless", sku: "ELE-003", description: "Mouse sem fio ergonômico 2.4GHz", costPrice: 45, unitPrice: 79.9, currentStock: 8, minStock: 15, maxStock: 300, unit: "un", location: "A1-03", categoryId: categories[0].id, supplierId: suppliers[0].id },
    { name: "Cabo HDMI 2m", sku: "ELE-004", description: "Cabo HDMI 2.0 de 2 metros", costPrice: 15, unitPrice: 34.9, currentStock: 0, minStock: 50, maxStock: 1000, unit: "un", location: "A1-04", categoryId: categories[0].id, supplierId: suppliers[0].id },
    { name: "Webcam Full HD", sku: "ELE-005", description: "Webcam 1080p com microfone", costPrice: 120, unitPrice: 199.9, currentStock: 35, minStock: 8, maxStock: 150, unit: "un", location: "A1-05", categoryId: categories[0].id, supplierId: suppliers[0].id },
    { name: "Papel A4 500fls", sku: "ESC-001", description: "Resma de papel A4 75g 500 folhas", costPrice: 22, unitPrice: 32.9, currentStock: 300, minStock: 50, maxStock: 2000, unit: "un", location: "B1-01", categoryId: categories[1].id, supplierId: suppliers[1].id },
    { name: "Caneta Esferográfica Azul", sku: "ESC-002", description: "Caixa com 50 canetas esferográficas azuis", costPrice: 35, unitPrice: 54.9, currentStock: 85, minStock: 20, maxStock: 500, unit: "cx", location: "B1-02", categoryId: categories[1].id, supplierId: suppliers[1].id },
    { name: "Grampeador Industrial", sku: "ESC-003", description: "Grampeador para 100 folhas", costPrice: 65, unitPrice: 99.9, currentStock: 12, minStock: 5, maxStock: 100, unit: "un", location: "B1-03", categoryId: categories[1].id, supplierId: suppliers[1].id },
    { name: "Caixa de Papelão Grande", sku: "EMB-001", description: "Caixa de papelão 60x40x40cm", costPrice: 4.5, unitPrice: 8.9, currentStock: 500, minStock: 100, maxStock: 5000, unit: "un", location: "C1-01", categoryId: categories[2].id, supplierId: suppliers[2].id },
    { name: "Fita Adesiva Transparente", sku: "EMB-002", description: "Rolo de fita adesiva 48mm x 100m", costPrice: 6, unitPrice: 12.9, currentStock: 3, minStock: 30, maxStock: 500, unit: "un", location: "C1-02", categoryId: categories[2].id, supplierId: suppliers[2].id },
    { name: "Plástico Bolha Rolo", sku: "EMB-003", description: "Rolo de plástico bolha 1.2m x 100m", costPrice: 85, unitPrice: 139.9, currentStock: 25, minStock: 5, maxStock: 100, unit: "un", location: "C1-03", categoryId: categories[2].id, supplierId: suppliers[2].id },
    { name: "Desinfetante 5L", sku: "LMP-001", description: "Desinfetante concentrado 5 litros", costPrice: 18, unitPrice: 29.9, currentStock: 40, minStock: 10, maxStock: 200, unit: "un", location: "D1-01", categoryId: categories[3].id, supplierId: suppliers[3].id },
    { name: "Detergente Neutro 500ml", sku: "LMP-002", description: "Detergente neutro para uso geral", costPrice: 3.5, unitPrice: 6.9, currentStock: 150, minStock: 30, maxStock: 1000, unit: "un", location: "D1-02", categoryId: categories[3].id, supplierId: suppliers[3].id },
    { name: "Furadeira de Impacto", sku: "FER-001", description: "Furadeira de impacto 750W", costPrice: 220, unitPrice: 349.9, currentStock: 18, minStock: 5, maxStock: 50, unit: "un", location: "E1-01", categoryId: categories[4].id, supplierId: suppliers[4].id },
    { name: "Jogo de Chaves Allen", sku: "FER-002", description: "Kit com 9 chaves allen 1.5mm a 10mm", costPrice: 28, unitPrice: 49.9, currentStock: 60, minStock: 10, maxStock: 200, unit: "un", location: "E1-02", categoryId: categories[4].id, supplierId: suppliers[4].id },
    { name: "Resina Epóxi 1kg", sku: "MPR-001", description: "Resina epóxi transparente para acabamento", costPrice: 95, unitPrice: 149.9, currentStock: 7, minStock: 10, maxStock: 100, unit: "kg", location: "F1-01", categoryId: categories[5].id, supplierId: suppliers[5].id },
    { name: "Tinta Acrílica Branca 18L", sku: "MPR-002", description: "Tinta acrílica premium branca 18 litros", costPrice: 180, unitPrice: 289.9, currentStock: 22, minStock: 5, maxStock: 80, unit: "un", location: "F1-02", categoryId: categories[5].id, supplierId: suppliers[5].id },
  ];

  const products = [];
  for (const p of prodData) {
    products.push(await prisma.product.upsert({ where: { sku: p.sku }, update: {}, create: p }));
  }
  console.log("Products created");

  // Purchase Orders
  await prisma.purchaseOrder.create({
    data: {
      orderNumber: "PO-202604-0001", status: "received", supplierId: suppliers[0].id, userId: admin.id,
      subtotal: 9500, tax: 950, shipping: 150, total: 10600,
      notes: "Reposição mensal de eletrônicos", expectedDate: new Date("2026-03-20"), receivedDate: new Date("2026-03-18"), createdAt: new Date("2026-03-10"),
      items: { create: [
        { productId: products[0].id, quantity: 10, unitPrice: 650, total: 6500, receivedQty: 10 },
        { productId: products[1].id, quantity: 20, unitPrice: 150, total: 3000, receivedQty: 20 },
      ]},
    },
  });

  await prisma.purchaseOrder.create({
    data: {
      orderNumber: "PO-202604-0002", status: "approved", supplierId: suppliers[1].id, userId: manager.id,
      subtotal: 3300, tax: 330, shipping: 80, total: 3710,
      notes: "Pedido urgente - estoque baixo", expectedDate: new Date("2026-04-20"), createdAt: new Date("2026-04-05"),
      items: { create: [
        { productId: products[5].id, quantity: 100, unitPrice: 22, total: 2200 },
        { productId: products[6].id, quantity: 20, unitPrice: 35, total: 700 },
        { productId: products[7].id, quantity: 5, unitPrice: 65, total: 325 },
      ]},
    },
  });

  await prisma.purchaseOrder.create({
    data: {
      orderNumber: "PO-202604-0003", status: "pending", supplierId: suppliers[2].id, userId: admin.id,
      subtotal: 2795, tax: 279.5, shipping: 120, total: 3194.5,
      expectedDate: new Date("2026-04-25"), createdAt: new Date("2026-04-10"),
      items: { create: [
        { productId: products[8].id, quantity: 200, unitPrice: 4.5, total: 900 },
        { productId: products[9].id, quantity: 100, unitPrice: 6, total: 600 },
        { productId: products[10].id, quantity: 15, unitPrice: 85, total: 1275 },
      ]},
    },
  });

  await prisma.purchaseOrder.create({
    data: {
      orderNumber: "PO-202604-0004", status: "draft", supplierId: suppliers[4].id, userId: manager.id,
      subtotal: 4900, tax: 490, shipping: 200, total: 5590,
      createdAt: new Date("2026-04-12"),
      items: { create: [
        { productId: products[13].id, quantity: 10, unitPrice: 220, total: 2200 },
        { productId: products[14].id, quantity: 50, unitPrice: 28, total: 1400 },
      ]},
    },
  });
  console.log("Purchase orders created");

  // Stock Movements
  const movements = [
    { productId: products[0].id, userId: admin.id, type: "in", quantity: 50, reason: "purchase", reference: "PO-202604-0001", createdAt: new Date("2026-03-18") },
    { productId: products[1].id, userId: admin.id, type: "in", quantity: 20, reason: "purchase", reference: "PO-202604-0001", createdAt: new Date("2026-03-18") },
    { productId: products[0].id, userId: manager.id, type: "out", quantity: 5, reason: "sale", reference: "VD-0453", createdAt: new Date("2026-03-25") },
    { productId: products[2].id, userId: manager.id, type: "out", quantity: 12, reason: "sale", reference: "VD-0460", createdAt: new Date("2026-04-01") },
    { productId: products[5].id, userId: admin.id, type: "in", quantity: 200, reason: "purchase", createdAt: new Date("2026-03-05") },
    { productId: products[5].id, userId: manager.id, type: "out", quantity: 50, reason: "sale", createdAt: new Date("2026-04-02") },
    { productId: products[8].id, userId: admin.id, type: "in", quantity: 300, reason: "purchase", createdAt: new Date("2026-02-28") },
    { productId: products[9].id, userId: manager.id, type: "out", quantity: 20, reason: "sale", createdAt: new Date("2026-04-05") },
    { productId: products[3].id, userId: admin.id, type: "out", quantity: 30, reason: "damage", notes: "Lote com defeito", createdAt: new Date("2026-04-08") },
    { productId: products[11].id, userId: manager.id, type: "in", quantity: 50, reason: "purchase", createdAt: new Date("2026-04-01") },
    { productId: products[15].id, userId: admin.id, type: "adjustment", quantity: 3, reason: "adjustment", notes: "Correção de inventário", createdAt: new Date("2026-04-10") },
    { productId: products[12].id, userId: manager.id, type: "out", quantity: 15, reason: "sale", createdAt: new Date("2026-04-12") },
    { productId: products[1].id, userId: admin.id, type: "out", quantity: 8, reason: "transfer", notes: "Transferência filial SP", createdAt: new Date("2026-04-13") },
    { productId: products[10].id, userId: manager.id, type: "in", quantity: 10, reason: "return", notes: "Devolução do cliente", createdAt: new Date("2026-04-14") },
  ];

  for (const m of movements) {
    await prisma.stockMovement.create({ data: m });
  }
  console.log("Stock movements created");

  // Alerts
  const alertData = [
    { productId: products[2].id, type: "low_stock", message: "Mouse Wireless - Estoque atual (8) abaixo do mínimo (15)" },
    { productId: products[3].id, type: "out_of_stock", message: "Cabo HDMI 2m - Produto sem estoque!" },
    { productId: products[9].id, type: "low_stock", message: "Fita Adesiva Transparente - Estoque atual (3) abaixo do mínimo (30)" },
    { productId: products[15].id, type: "low_stock", message: "Resina Epóxi 1kg - Estoque atual (7) abaixo do mínimo (10)" },
  ];

  for (const a of alertData) {
    await prisma.alert.create({ data: a });
  }
  console.log("Alerts created");

  console.log("\n✓ Seed completed!");
  console.log("\nCredenciais de acesso:");
  console.log("  Admin: admin@stockpro.com / admin123");
  console.log("  Gerente: gerente@stockpro.com / gerente123");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
