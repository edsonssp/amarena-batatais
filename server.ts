import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";
import { MongoClient, ObjectId, Db } from "mongodb";
import { MercadoPagoConfig, Preference, Payment } from "mercadopago";
import jwt from "jsonwebtoken";
import admin from "firebase-admin";
import { GoogleGenAI } from "@google/genai";
import { sendOrderToSaipos } from "./src/services/saipos.ts";

dotenv.config();

// --- Environment Variables ---
const MONGO_URL = process.env.MONGO_URL;
const DB_NAME = process.env.DB_NAME || "amarena_db";
const MP_ACCESS_TOKEN = process.env.MERCADO_PAGO_ACCESS_TOKEN;
const JWT_SECRET = process.env.JWT_SECRET || "amarena_fallback_secret_2025";
const ADMIN_USER = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASS = process.env.ADMIN_PASSWORD || "admin123";

console.log("[Amarena] Starting startup sequence...");

// --- Lazy Initialization of Firebase Admin ---
let adminInitialized = false;

function initFirebaseAdmin() {
  if (!adminInitialized) {
    try {
      admin.initializeApp({
        credential: admin.credential.applicationDefault()
      });
      adminInitialized = true;
      console.log("[Amarena] Firebase Admin initialized.");
    } catch (err) {
      console.warn("[Amarena] Firebase Admin failed to initialize. Push notifications might not work.", err);
    }
  }
}

// --- Lazy Initialization of MongoDB ---
let dbClient: MongoClient | null = null;
let database: Db | null = null;
let dbConnectingPromise: Promise<Db> | null = null;

async function getDb() {
  if (database) return database;
  
  if (!dbConnectingPromise) {
    dbConnectingPromise = (async () => {
      try {
        if (!MONGO_URL) {
          throw new Error("MONGO_URL environment variable is not defined. Please set it in AI Studio Settings.");
        }
        console.log("[Amarena] Establishing MongoDB connection...");
        dbClient = new MongoClient(MONGO_URL, {
          maxPoolSize: 10,
          minPoolSize: 2,
          serverSelectionTimeoutMS: 5000,
          connectTimeoutMS: 10000,
        });
        
        await dbClient.connect();
        const db = dbClient.db(DB_NAME);
        database = db;
        
        console.log(`[Amarena] Successfully connected to MongoDB: ${DB_NAME}`);
        return db;
      } catch (error) {
        dbConnectingPromise = null;
        console.error("[Amarena] MongoDB connection error:", error instanceof Error ? error.message : String(error));
        throw error;
      }
    })();
  }
  
  return dbConnectingPromise;
}

let geminiClient: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI {
  if (!geminiClient) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY environment variable is not defined");
    }
    geminiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return geminiClient;
}

// --- Mercado Pago Setup ---
let mpClient: MercadoPagoConfig | null = null;

function getMpClient() {
  if (!mpClient) {
    if (!MP_ACCESS_TOKEN) {
      throw new Error("MERCADO_PAGO_ACCESS_TOKEN environment variable is not defined");
    }
    mpClient = new MercadoPagoConfig({ accessToken: MP_ACCESS_TOKEN });
  }
  return mpClient;
}

// --- Middleware ---
const authenticateAdmin = (req: express.Request & { user?: { username: string; role: string } }, res: express.Response, next: express.NextFunction) => {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { username: string; role: string };
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  console.log("[Amarena] Initialization Info:");
  console.log("  - DB Status:", MONGO_URL ? "URL Provided" : "URL MISSING");
  console.log("  - MP Status:", MP_ACCESS_TOKEN ? "Token Provided" : "Token MISSING");
  console.log("  - ENV:", process.env.NODE_ENV || "development");

  // IMMEDIATELY START LISTENING to satisfy health checks
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Amarena] Listening on port ${PORT} (satisfying health checks)`);
  });

  app.disable("x-powered-by");
  const allowedOrigins = new Set([
    "https://amarenapassos.com.br",
    "https://www.amarenapassos.com.br",
    "https://chat.amarenapassos.com.br",
    "capacitor://localhost",
    "http://localhost",
    "https://localhost",
    "http://localhost:3000",
    "http://localhost:5173",
    ...(process.env.WHATSAPP_TEST_MODE === "true"
      ? [
          "https://teste.amarenapassos.com.br",
          "https://amarena-batatais.onrender.com",
          "http://localhost:3001",
          "http://127.0.0.1:3001",
        ]
      : [])
  ]);
  app.use(cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.has(origin)) return cb(null, true);
      return cb(new Error("Origem não autorizada pelo CORS"));
    }
  }));
  app.use(express.json({
    limit: "10mb",
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    }
  }));

  // Pre-connect and ensure indexes in background
  getDb().then(async (db) => {
    try {
      console.log("[Amarena] Ensuring database indexes...");
      await db.collection("products").createIndex({ category: 1 });
      await db.collection("products").createIndex({ active: 1 });
      await db.collection("orders").createIndex({ "clientInfo.phone": 1, createdAt: -1 });
      await db.collection("orders").createIndex({ createdAt: -1 });
      await db.collection("orders").createIndex({ status: 1 });
      await db.collection("pushTokens").createIndex({ token: 1 }, { unique: true });
      try {
        await db.command({
          collMod: "whatsapp_chat_history",
          index: { keyPattern: { createdAt: 1 }, expireAfterSeconds: 604800 }
        });
      } catch {
        await db.collection("whatsapp_chat_history").createIndex({ createdAt: 1 }, { expireAfterSeconds: 604800 });
      }
      await db.collection("whatsapp_chat_history").createIndex({ from: 1, createdAt: -1 });
      console.log("[Amarena] Database indexes ensured.");
    } catch (idxErr) {
      console.warn("[Amarena] Index creation warning:", idxErr instanceof Error ? idxErr.message : String(idxErr));
    }
  }).catch(err => {
    console.warn("[Amarena] Background DB startup failed:", err.message);
  });

  app.get("/api/health", async (_req, res) => {
    try {
      if (database) {
        await database.command({ ping: 1 });
        const isTestEnv = process.env.WHATSAPP_TEST_MODE === "true";
        return res.json({
          status: "ok",
          database: "connected",
          mode: process.env.NODE_ENV || "development",
          testMode: isTestEnv,
          ...(isTestEnv
            ? {
                db: DB_NAME,
                saiposDryRun: process.env.SAIPOS_DRY_RUN === "true",
                saiposStoreId: process.env.SAIPOS_STORE_ID || "",
                saiposBaseUrl: process.env.SAIPOS_BASE_URL || "https://order-api.saipos.com",
              }
            : {})
        });
      }
      res.json({ status: "ok", database: "not_connected_yet", mode: process.env.NODE_ENV || "development" });
    } catch (err: unknown) {
      res.status(500).json({ status: "error", error: String(err) });
    }
  });

  // Auth
  app.post("/api/admin/login", async (req, res) => {
    const { username, password } = req.body;
    if (username === ADMIN_USER && password === ADMIN_PASS) {
      const token = jwt.sign({ username, role: "admin" }, JWT_SECRET, { expiresIn: "7d" });
      return res.json({ token, username });
    }
    res.status(401).json({ error: "Credenciais inválidas" });
  });

  // Products
  app.get("/api/products", async (req, res) => {
    try {
      const db = await getDb();
      const products = await db.collection("products").find().toArray();
      res.json(products.map(p => ({ ...p, id: p._id.toString() })));
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.post("/api/products", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const { name, category, subcategory, price, description, image, active } = req.body;
      const result = await db.collection("products").insertOne({ 
        name, 
        category, 
        subcategory,
        price: parseFloat(price), 
        description, 
        image,
        active: active !== undefined ? active : true,
        createdAt: new Date() 
      });
      res.status(201).json({ id: result.insertedId });
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.put("/api/products/:id", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const { name, category, subcategory, price, description, image, active } = req.body;
      await db.collection("products").updateOne(
        { _id: new ObjectId(req.params.id) },
        { 
          $set: { 
            name, 
            category, 
            subcategory,
            price: parseFloat(price), 
            description, 
            image,
            active: active !== undefined ? active : true,
            updatedAt: new Date() 
          } 
        }
      );
      res.json({ message: "Produto atualizado" });
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.delete("/api/products/:id", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      await db.collection("products").deleteOne({ _id: new ObjectId(req.params.id) });
      res.json({ message: "Produto removido" });
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

// Helper function to send notification to a phone
async function sendNotificationToPhone(phone: string, title: string, body: string, db: Db) {
  try {
    initFirebaseAdmin();
    const tokens = await db.collection("pushTokens").find({ phone }).toArray();
    const registrationTokens = tokens.map(t => t.token);

    if (registrationTokens.length > 0) {
      await admin.messaging().sendEachForMulticast({
        tokens: registrationTokens,
        notification: { title, body },
      });
      console.log(`[Amarena] Push notification sent to phone ${phone}`);
    }
  } catch (err) {
    console.error("[Amarena] Error sending push notification:", err);
  }
}

  // Push Notifications
  app.post("/api/push-token", async (req, res) => {
    try {
      const db = await getDb();
      const { token, phone } = req.body;
      const updateData: any = { token, updatedAt: new Date() };
      if (phone) updateData.phone = phone;

      await db.collection("pushTokens").updateOne(
        { token },
        { $set: updateData },
        { upsert: true }
      );
      res.json({ message: "Token registered" });
    } catch(err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.post("/api/admin/push-notification", authenticateAdmin, async (req, res) => {
    try {
      initFirebaseAdmin();
      const db = await getDb();
      const { title, body } = req.body;
      
      const tokens = await db.collection("pushTokens").find().toArray();
      const registrationTokens = tokens.map(t => t.token);

      if (registrationTokens.length > 0) {
        await admin.messaging().sendEachForMulticast({
          tokens: registrationTokens,
          notification: { title, body },
        });
      }
      res.json({ message: "Notificações enviadas" });
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.get("/api/orders/user/:phone", async (req, res) => {
    try {
      const db = await getDb();
      const phone = req.params.phone;
      const orders = await db.collection("orders").find({ "clientInfo.phone": phone }).sort({ createdAt: -1 }).toArray();
      res.json(orders.map(o => ({ ...o, id: o._id.toString() })));
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      // Validação automática de horário oficial de Brasília (12:00 às 21:00) — liberada em modo teste local
      const now = new Date();
      const brHour = (now.getUTCHours() - 3 + 24) % 24;
      if (process.env.WHATSAPP_TEST_MODE !== "true" && (brHour < 12 || brHour >= 21)) {
        return res.status(400).json({
          error: "Delivery fechado",
          message: "O delivery está fechado no momento. Nosso horário de funcionamento é todos os dias das 12h às 21h."
        });
      }

      const db = await getDb();
      const { items, total, deliveryFee, paymentMethod, clientInfo, source } = req.body;
      const sDocOrder: any = await db.collection("settings").findOne({ _id: new ObjectId("000000000000000000000001") });
      const hasKitchenPrepItem = Array.isArray(items) && items.some((it: any) => /a[cç]a[ií]|milk\s*shake|sundae/i.test(String(it?.name || "")));
      if (sDocOrder?.isKitchenPaused === true && hasKitchenPrepItem) {
        return res.status(400).json({
          error: "Cozinha pausada para Açaí e Milkshake",
          message: "Estamos com alta demanda na cozinha! Açaí e Milkshake estão pausados por alguns minutinhos. Sorvetes, Picolés e Monte seu Pote seguem liberados normalmente!"
        });
      }
      const orderDoc = {
        items: items || [],
        total: Number(total) || 0,
        deliveryFee: Number(deliveryFee) || 0,
        paymentMethod: paymentMethod || "Não informado",
        clientInfo: clientInfo || {},
        source: source === "whatsapp_ia" ? "whatsapp_ia" : "app",
        status: "pending",
        archived: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      const result = await db.collection("orders").insertOne(orderDoc);
      
      console.log(`[Amarena] New order created in database with ID: ${result.insertedId.toString()}`);
      
      // Assincronamente envia para a Saipos
      sendOrderToSaipos({ ...orderDoc, _id: result.insertedId });
      
      res.status(201).json({ id: result.insertedId.toString() });
    } catch (err: unknown) {
      console.error("[Amarena] Error creating order:", err);
      res.status(500).json({ error: String(err) });
    }
  });

  // Official WhatsApp Cloud API Webhook Verification (GET)
  app.get("/api/v1/webhooks/whatsapp", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    const localVerifyToken = process.env.META_VERIFY_TOKEN;

    if (mode === "subscribe" && token === localVerifyToken) {
      console.log("[Amarena-WhatsApp] ✓ Webhook verificado e ativo com sucesso pela Meta!");
      res.status(200).send(challenge);
    } else {
      console.error("[Amarena-WhatsApp] ✗ Falha na validação do Webhook: token incorreto.");
      res.sendStatus(403);
    }
  });

  // Official WhatsApp Cloud API Webhook Receiver (POST)
  let hmacMismatchWarned = false;
  app.post("/api/v1/webhooks/whatsapp", (req, res) => {
    const body = req.body;
    const expectedPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const incomingPhoneId = body?.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
    const sig = String(req.headers["x-hub-signature-256"] || "");

    if (
      body?.object !== "whatsapp_business_account" ||
      !sig.startsWith("sha256=") ||
      (expectedPhoneId && incomingPhoneId !== expectedPhoneId)
    ) {
      console.warn("[Amarena-WhatsApp] Payload de webhook inválido bloqueado.");
      return res.sendStatus(403);
    }

    const appSecret = process.env.META_APP_SECRET;
    if (appSecret && (req as any).rawBody) {
      const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update((req as any).rawBody).digest("hex");
      const valid = sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
      if (!valid) {
        if (process.env.META_STRICT_HMAC === "true") {
          console.warn("[Amarena-WhatsApp] Assinatura HMAC inválida bloqueada (modo estrito).");
          return res.sendStatus(403);
        }
        if (!hmacMismatchWarned) {
          hmacMismatchWarned = true;
          console.warn("[Amarena-WhatsApp] Aviso: META_APP_SECRET no .env diverge da assinatura Meta; usando validação por phone_number_id até atualizar a chave.");
        }
      }
    }
    res.sendStatus(200);
    handleOfficialWhatsAppWebhook(body);
  });

  // --- Controles de qualidade do Atendente WhatsApp (dedup, debounce 3s, pausa humana 30min, anti-spam, alertas) ---
  const seenWhatsappMsgIds = new Map<string, number>();
  const humanPauseUntil = new Map<string, number>();
  const pendingTextBatches = new Map<string, { texts: string[]; timer: NodeJS.Timeout; lastBody: any }>();

  function isScamSpamMessage(text: string): boolean {
    const t = String(text || "");
    if (!/https?:\/\//i.test(t)) return false;
    return /(uikgz\.buzz|recebi mesmo r\$|achei que era mentira.*r\$|testa a[ií].*http|ganhe r\$.*http|\.buzz\/)/i.test(t);
  }

  function isUrgentComplaint(text: string): boolean {
    return /(n[aã]o recebi|atrasad[oa]|demorand|cad[eê] meu pedido|pedido errado|faltou|esqueceram|reclama[cç]|cancelar pedido|falar com (um )?(humano|atendente|gerente))/i.test(
      String(text || "")
    );
  }

  function sendUrgentAlertToManager(customerName: string, from: string, text: string) {
    const target = process.env.ALERT_WHATSAPP_NUMBER || "5535997509179";
    const gatewayUrl = process.env.WHATSAPP_ALERT_GATEWAY_URL || "http://host.docker.internal:3005/send";
    const alertMsg = `🚨 *ALERTA AMARENA PASSOS*\n\nCliente: *${customerName}* (${from})\nMensagem: "${String(text).slice(0, 300)}"\n\n👉 Abrir chat: https://amarenapassos.com.br/#whatsapp`;
    fetch(gatewayUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number: target, message: alertMsg }),
      signal: AbortSignal.timeout(8000),
    }).catch((err) => console.warn("[Amarena-WhatsApp] Aviso ao enviar alerta gerencial:", err?.message || err));
  }

  function getBrasiliaTimeInfo() {
    const now = new Date();
    const brNow = new Date(now.getTime() - 3 * 60 * 60 * 1000);
    const brHour = brNow.getUTCHours();
    const brMin = brNow.getUTCMinutes();
    const dateStr = brNow.toISOString().slice(0, 10);
    const timeStr = `${String(brHour).padStart(2, "0")}:${String(brMin).padStart(2, "0")}`;
    return { brHour, brMin, dateStr, timeStr };
  }

  // --- Gerador de Pedido Oficial no App/Saipos a partir da confirmação do WhatsApp IA (preço SEMPRE calculado pelo servidor) ---
  async function createOrderFromWhatsAppAI(
    dbInstance: any,
    rawJson: string,
    ctx: {
      from: string;
      customerName: string;
      settings: any;
      activeProducts: any[];
      isBalcaoOpenNow: boolean;
      isDeliveryOpenNow: boolean;
    }
  ): Promise<{ id: string; shortId: string; total: number; itemsCount: number } | null> {
    try {
      const parsed = JSON.parse(rawJson);
      const isDelivery = String(parsed?.deliveryType || "delivery").toLowerCase() !== "pickup";
      const isTest = process.env.WHATSAPP_TEST_MODE === "true";

      // Trava de segurança: se a cozinha estiver pausada por sobrecarga, bloqueia APENAS Açaí e Milkshake (Sorvetes, Picolés e Potes continuam liberados!)
      if (ctx.settings?.isKitchenPaused === true) {
        const hasPrep = Array.isArray(parsed?.items) && parsed.items.some((it: any) => {
          const t = String(it?.type || "").toLowerCase();
          const n = String(it?.name || "");
          return t === "acai" || t === "milkshake" || /a[cç]a[ií]|milk\s*shake|sundae/i.test(n);
        });
        if (hasPrep) {
          console.log("[Amarena-WhatsApp-Order] Bloqueado: cozinha pausada para Açaí e Milkshake.");
          return null;
        }
      }

      // Trava de segurança: em produção, NUNCA grava pedido com loja fechada
      if (!isTest) {
        if (ctx.settings?.isStoreOpen === false) return null;
        if (isDelivery && !ctx.isDeliveryOpenNow) return null;
        if (!isDelivery && !ctx.isBalcaoOpenNow) return null;
      }

      const norm = (s: string) =>
        String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

      const addonsCatalog = (ctx.activeProducts || []).filter(
        (p: any) => norm(p.category) === "addon" && Number(p.price || 0) > 0
      );
      const findAddon = (addonName: string) => {
        const target = norm(addonName);
        return addonsCatalog.find((a: any) => {
          const an = norm(a.name);
          return an === target || an.includes(target) || target.includes(an);
        });
      };

      const acaiDefaultPrices: Record<string, { label: string; price: number }> = {
        "300": { label: "300ml (Copo)", price: Number(ctx.settings?.acai?.["300"] ?? 19.9) },
        "400": { label: "400ml (Copo)", price: Number(ctx.settings?.acai?.["400"] ?? 24.9) },
        "500": { label: "500ml (Copo)", price: Number(ctx.settings?.acai?.["500"] ?? 29.9) },
        "700": { label: "700ml (Copo)", price: Number(ctx.settings?.acai?.["700"] ?? 36.9) },
        "M500": { label: "Tigela M (500ml)", price: Number(ctx.settings?.acai?.["M500"] ?? 35.9) },
        "G800": { label: "Tigela G (800ml)", price: Number(ctx.settings?.acai?.["G800"] ?? 49.9) },
      };
      const milkDefaultPrices: Record<string, number> = {
        "300": Number(ctx.settings?.milkshake?.["300"] ?? 21.9),
        "400": Number(ctx.settings?.milkshake?.["400"] ?? 25.9),
        "500": Number(ctx.settings?.milkshake?.["500"] ?? 28.9),
        "700": Number(ctx.settings?.milkshake?.["700"] ?? 35.9),
      };
      const poteDefaultPrices: Record<string, number> = {
        "1L": Number(ctx.settings?.potePersonalizado?.["1L"] ?? 38),
        "1.5L": Number(ctx.settings?.potePersonalizado?.["1.5L"] ?? 50),
        "2L": Number(ctx.settings?.potePersonalizado?.["2L"] ?? 60),
      };

      const rawItems = Array.isArray(parsed?.items) ? parsed.items : [];
      const resolvedItems: { name: string; price: number; quantity: number }[] = [];

      for (const it of rawItems) {
        const qty = Math.max(1, Math.min(20, Number(it?.quantity || 1)));
        const itType = norm(it?.type || "");
        const sizeRaw = String(it?.size || "").replace(/\s+/g, "").toUpperCase();

        if (itType === "acai") {
          let sizeKey = sizeRaw.replace(/ML$/i, "");
          if (sizeKey === "M" || sizeKey === "TIGELAM") sizeKey = "M500";
          if (sizeKey === "G" || sizeKey === "800" || sizeKey === "TIGELAG") sizeKey = "G800";
          const spec = acaiDefaultPrices[sizeKey];
          if (!spec) continue;

          let unitPrice = spec.price;
          const parts: string[] = [];
          if (it?.iceCream && norm(it.iceCream) !== "nenhum" && norm(it.iceCream) !== "sem" && norm(it.iceCream) !== "nao") {
            const icClean = String(it.iceCream).trim();
            const icLabel = /^sorvete/i.test(icClean) ? icClean : `Sorvete de ${icClean}`;
            parts.push(`COM ${icLabel.toUpperCase()}`);
          }
          if (Array.isArray(it?.freeToppings)) {
            for (const ft of it.freeToppings) {
              if (ft && String(ft).trim()) parts.push(String(ft).trim());
            }
          }
          if (Array.isArray(it?.paidAddons)) {
            for (const pa of it.paidAddons) {
              const found = findAddon(String(pa || ""));
              if (found) {
                unitPrice += Number(found.price);
                parts.push(`+${found.name}`);
              }
            }
          }
          const detailStr = parts.length > 0 ? ` (${parts.join(", ")})` : "";
          resolvedItems.push({
            name: `Açaí ${spec.label}${detailStr}`,
            price: Number(unitPrice.toFixed(2)),
            quantity: qty,
          });
        } else if (itType === "milkshake") {
          const sizeKey = sizeRaw.replace(/ML$/i, "");
          const base = milkDefaultPrices[sizeKey];
          if (!base) continue;
          let unitPrice = base;
          const parts: string[] = [];
          if (it?.flavor) parts.push(String(it.flavor).trim());
          if (Array.isArray(it?.paidAddons)) {
            for (const pa of it.paidAddons) {
              const found = findAddon(String(pa || ""));
              if (found) {
                unitPrice += Number(found.price);
                parts.push(`+${found.name}`);
              }
            }
          }
          resolvedItems.push({
            name: `Milkshake ${sizeKey}ml${parts.length ? ` (${parts.join(", ")})` : ""}`,
            price: Number(unitPrice.toFixed(2)),
            quantity: qty,
          });
        } else if (itType === "pote") {
          const normalizedSize = sizeRaw.replace(",", ".");
          const sizeKey = normalizedSize.includes("1.5") ? "1.5L" : normalizedSize.includes("2") ? "2L" : "1L";
          const base = poteDefaultPrices[sizeKey];
          if (!base) continue;
          const flavors = Array.isArray(it?.flavors) ? it.flavors.filter(Boolean).join(", ") : String(it?.flavor || "");
          resolvedItems.push({
            name: `Pote Personalizado ${sizeKey}${flavors ? ` (${flavors})` : ""}`,
            price: Number(base.toFixed(2)),
            quantity: qty,
          });
        } else {
          const targetName = norm(it?.name || "");
          if (!targetName) continue;
          const matched = (ctx.activeProducts || []).find((p: any) => {
            const pn = norm(p.name);
            return Number(p.price || 0) > 0 && (pn === targetName || pn.includes(targetName) || targetName.includes(pn));
          });
          if (matched) {
            resolvedItems.push({
              name: String(matched.name),
              price: Number(Number(matched.price).toFixed(2)),
              quantity: qty,
            });
          }
        }
      }

      if (resolvedItems.length === 0) {
        console.warn("[Amarena-WhatsApp-Order] Nenhum item válido resolvido no catálogo; abortando criação.");
        return null;
      }

      const itemsSubtotal = resolvedItems.reduce((acc, i) => acc + i.price * i.quantity, 0);
      const serverDeliveryFee = isDelivery ? Number(ctx.settings?.deliveryFee ?? 10) : 0;
      const serverTotal = Number((itemsSubtotal + serverDeliveryFee).toFixed(2));

      // Anti-duplicidade: mesmo telefone + mesmo total nos últimos 60s
      const dupCutoff = new Date(Date.now() - 60 * 1000);
      const existingDup = await dbInstance.collection("orders").findOne({
        source: "whatsapp_ia",
        "clientInfo.phone": ctx.from,
        total: serverTotal,
        createdAt: { $gte: dupCutoff },
      });
      if (existingDup) {
        console.log(`[Amarena-WhatsApp-Order] Duplicata evitada para ${ctx.from} (#${existingDup._id.toString().slice(-6)}).`);
        return {
          id: existingDup._id.toString(),
          shortId: existingDup._id.toString().slice(-6).toUpperCase(),
          total: serverTotal,
          itemsCount: resolvedItems.length,
        };
      }

      const payRaw = norm(parsed?.paymentMethod || "");
      const isCash = payRaw.includes("dinheiro") || payRaw.includes("cash");
      const normalizedPayment = isCash ? "Dinheiro" : "Cartão na entrega";

      const orderDoc = {
        items: resolvedItems,
        total: serverTotal,
        deliveryFee: serverDeliveryFee,
        paymentMethod: normalizedPayment,
        changeFor: isCash ? Number(parsed?.changeFor || 0) : 0,
        clientInfo: {
          name: String(parsed?.customerName || ctx.customerName || "Cliente WhatsApp").trim(),
          phone: ctx.from,
          deliveryType: isDelivery ? "delivery" : "pickup",
          address: isDelivery ? String(parsed?.address || "Endereço informado no WhatsApp").trim() : "Retirada na loja",
          number: isDelivery ? String(parsed?.number || "S/N").trim() : "",
          district: isDelivery ? String(parsed?.district || "Centro").trim() : "",
          reference: String(parsed?.reference || "").trim(),
        },
        source: "whatsapp_ia",
        status: "pending",
        archived: false,
        notes: "Pedido gerado automaticamente pelo Agente WhatsApp IA",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await dbInstance.collection("orders").insertOne(orderDoc);
      const orderId = result.insertedId.toString();
      const shortId = orderId.slice(-6).toUpperCase();
      console.log(`[Amarena-WhatsApp-Order] Pedido #${shortId} criado no App (total R$ ${serverTotal.toFixed(2)}, origem=whatsapp_ia)!`);

      // Dispara para a Saipos (em modo teste local cai automaticamente no SAIPOS_DRY_RUN=true)
      sendOrderToSaipos({ ...orderDoc, _id: result.insertedId });

      return { id: orderId, shortId, total: serverTotal, itemsCount: resolvedItems.length };
    } catch (err: any) {
      console.error("[Amarena-WhatsApp-Order] Erro ao gerar pedido a partir do JSON da IA:", err?.message || err);
      return null;
    }
  }

  async function handleOfficialWhatsAppWebhook(
    body: any,
    mergedTextOverride?: string,
    testCollector?: { replyText?: string; orderCreated?: any }
  ) {
    try {
      const entry = body?.entry?.[0];
      const change = entry?.changes?.[0];
      const value = change?.value;

      if (!value || !value.messages || value.messages.length === 0) {
        if (value?.statuses) {
          console.log(`[Amarena-WhatsApp] Status de entrega recebido: ${value.statuses[0]?.status}`);
        }
        return;
      }

      const messageObj = value.messages[0];
      const from = messageObj.from;
      const messageType = messageObj.type;
      const customerName = value.contacts?.[0]?.profile?.name || 'Cliente';
      const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || value.metadata?.phone_number_id;

      // 1. Deduplicação por message_id (evita respostas duplicadas/triplicadas em retry da Meta)
      if (!mergedTextOverride && messageObj.id) {
        const nowMs = Date.now();
        if (seenWhatsappMsgIds.has(messageObj.id)) {
          console.log(`[Amarena-WhatsApp] Mensagem duplicada ignorada (${messageObj.id}).`);
          return;
        }
        seenWhatsappMsgIds.set(messageObj.id, nowMs);
        if (seenWhatsappMsgIds.size > 500) {
          for (const [k, ts] of seenWhatsappMsgIds.entries()) {
            if (nowMs - ts > 10 * 60 * 1000) seenWhatsappMsgIds.delete(k);
          }
        }
      }

      if (!['text', 'audio', 'image'].includes(messageType)) {
        console.log(`[Amarena-WhatsApp] Tipo de mensagem (${messageType}) ignorado.`);
        return;
      }

      const accessToken = process.env.META_ACCESS_TOKEN;
      const imageCaption = messageObj.image?.caption?.trim() || '';
      let customerText =
        mergedTextOverride !== undefined
          ? mergedTextOverride
          : messageType === 'text'
          ? (messageObj.text?.body || '')
          : messageType === 'audio'
          ? '[🎤 Áudio enviado pelo cliente]'
          : imageCaption
          ? `[🖼️ Imagem] ${imageCaption}`
          : '[🖼️ Imagem enviada pelo cliente]';

      // 2. Filtro anti-spam de links de golpe
      if (messageType === 'text' && isScamSpamMessage(customerText)) {
        console.log(`[Amarena-WhatsApp] Spam/golpe ignorado de ${from}.`);
        return;
      }

      // 3. Agrupamento (debounce 3.2s) para mensagens de texto picadas ("oii" + "boa noite!")
      if (messageType === 'text' && mergedTextOverride === undefined) {
        const existing = pendingTextBatches.get(from);
        if (existing) {
          clearTimeout(existing.timer);
          existing.texts.push(customerText);
          existing.lastBody = body;
          existing.timer = setTimeout(() => {
            const batch = pendingTextBatches.get(from);
            pendingTextBatches.delete(from);
            if (batch) handleOfficialWhatsAppWebhook(batch.lastBody, batch.texts.join("\n"));
          }, 3200);
          return;
        }
        const timer = setTimeout(() => {
          const batch = pendingTextBatches.get(from);
          pendingTextBatches.delete(from);
          if (batch) handleOfficialWhatsAppWebhook(batch.lastBody, batch.texts.join("\n"));
        }, 3200);
        pendingTextBatches.set(from, { texts: [customerText], timer, lastBody: body });
        return;
      }

      console.log(`[Amarena-WhatsApp] Mensagem (${messageType}) recebida de ${customerName} (${from}): "${customerText}"`);

      // 4. Se atendente humano assumiu pelo Admin nos últimos 30 min: grava no histórico mas NÃO atravessa com IA
      const pausedUntil = humanPauseUntil.get(from) || 0;
      if (Date.now() < pausedUntil) {
        console.log(`[Amarena-WhatsApp] IA pausada para ${from} (atendimento humano ativo). Gravando mensagem apenas no chat Admin.`);
        try {
          const dbP = await getDb();
          await dbP.collection("whatsapp_chat_history").insertOne({
            from,
            customerName,
            role: "user",
            text: customerText,
            createdAt: new Date()
          });
        } catch {}
        return;
      }

      // 5. Detecção de atraso/reclamação urgente -> alerta no WhatsApp gerencial + marca no chat do App
      const urgentHit = isUrgentComplaint(customerText);
      if (urgentHit) {
        console.warn(`[Amarena-WhatsApp] ALERTA URGENTE disparado para ${customerName} (${from})`);
        sendUrgentAlertToManager(customerName, from, customerText);
      }

      // 0. Marca a mensagem como lida E ativa os 3 pontinhos ("digitando...") na hora
      if (messageObj.id && accessToken && phoneNumberId) {
        fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            status: 'read',
            message_id: messageObj.id,
            typing_indicator: { type: 'text' },
          }),
        }).catch(err => console.warn('[Amarena-WhatsApp] Aviso ao marcar como lido/digitando:', err?.message));
      }

      // 0.5 Baixa mídia (áudio ou imagem) da Meta Cloud API para enviar ao Gemini multimodal
      let mediaInline: { mimeType: string; data: string } | null = null;
      let mediaDownloadFailed = false;
      if ((messageType === 'audio' || messageType === 'image') && accessToken) {
        const mediaId = messageType === 'audio' ? messageObj.audio?.id : messageObj.image?.id;
        if (mediaId) {
          try {
            const metaResp = await fetch(`https://graph.facebook.com/v20.0/${mediaId}`, {
              headers: { 'Authorization': `Bearer ${accessToken}` }
            });
            const metaData: any = await metaResp.json();
            if (!metaResp.ok || !metaData?.url) {
              throw new Error(metaData?.error?.message || 'URL de mídia não retornada pela Meta');
            }
            if (metaData.file_size && metaData.file_size > 10 * 1024 * 1024) {
              throw new Error('Arquivo de mídia excede 10MB');
            }
            const binResp = await fetch(metaData.url, {
              headers: { 'Authorization': `Bearer ${accessToken}` }
            });
            if (!binResp.ok) {
              throw new Error(`Falha ao baixar bytes da mídia (HTTP ${binResp.status})`);
            }
            const arrayBuf = await binResp.arrayBuffer();
            const rawMime = metaData.mime_type || (messageType === 'audio' ? 'audio/ogg' : 'image/jpeg');
            const cleanMime = String(rawMime).split(';')[0].trim();
            mediaInline = {
              mimeType: cleanMime,
              data: Buffer.from(arrayBuf).toString('base64')
            };
            console.log(`[Amarena-WhatsApp] Mídia (${messageType}, ${cleanMime}, ${arrayBuf.byteLength} bytes) baixada com sucesso.`);
          } catch (mErr: any) {
            mediaDownloadFailed = true;
            console.error(`[Amarena-WhatsApp] Erro ao baixar mídia (${messageType}):`, mErr?.message);
          }
        }
      }

      // 1. Busca produtos ativos, histórico e configurações em tempo real no MongoDB
      let settings: any = {};
      let productsList = "";
      let activeProducts: any[] = [];
      let pausedProductNames: string[] = [];
      let conversationHistory: any[] = [];
      let dbInstance: any = null;
      let isBalcaoOpenNow = false;
      let isDeliveryOpenNow = false;

      try {
        dbInstance = await getDb();

        // Salva a mensagem recebida do cliente no histórico
        try {
          await dbInstance.collection("whatsapp_chat_history").insertOne({
            from,
            customerName,
            role: "user",
            text: customerText,
            urgent: urgentHit || undefined,
            createdAt: new Date()
          });
          if (urgentHit) {
            await dbInstance.collection("whatsapp_chat_history").insertOne({
              from,
              customerName,
              role: "assistant",
              sender: "alert",
              urgent: true,
              text: "🚨 ALERTA URGENTE: Cliente relatou possível atraso ou problema no pedido. Notificação enviada para 5535997509179.",
              createdAt: new Date(Date.now() + 5)
            });
          }
        } catch (hErr) {
          console.warn("[Amarena-WhatsApp] Erro ao gravar mensagem no historico:", hErr);
        }

        // Busca as últimas mensagens deste cliente nas últimas 2 horas (contexto ativo)
        try {
          const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
          const rawHistory = await dbInstance.collection("whatsapp_chat_history")
            .find({ from, createdAt: { $gte: twoHoursAgo } })
            .sort({ createdAt: -1 })
            .limit(8)
            .toArray();
          conversationHistory = rawHistory.reverse();
        } catch (hFetchErr) {
          console.warn("[Amarena-WhatsApp] Erro ao buscar historico recente:", hFetchErr);
        }

        const allProducts = await dbInstance.collection("products").find({}).toArray();
        const products = allProducts.filter((p: any) => p.active !== false);
        activeProducts = products;
        const pausedProductNames = allProducts
          .filter((p: any) => p.active === false && p.category !== "promos")
          .map((p: any) => p.name)
          .filter(Boolean)
          .slice(0, 30);

        // Busca configurações e promoção oficial cadastrada no aplicativo
        let settingsDoc = null;
        try {
          settingsDoc = await dbInstance.collection("settings").findOne({ _id: new ObjectId("000000000000000000000001") });
        } catch (sErr) {
          console.warn("[Amarena-WhatsApp] Erro ao buscar settings por ObjectId:", sErr);
        }
        if (!settingsDoc || !settingsDoc.activePromotionTitle) {
          settingsDoc = await dbInstance.collection("settings").findOne({ activePromotionTitle: { $exists: true, $ne: "" } });
        }
        if (!settingsDoc) {
          settingsDoc = await dbInstance.collection("settings").findOne();
        }
        settings = settingsDoc || {};
        console.log(`[Amarena-WhatsApp] Settings carregadas do app: title="${settings.activePromotionTitle || ''}", body="${settings.activePromotionBody || ''}"`);

        if (products && products.length > 0) {
          productsList = "PRODUTOS, PICOLÉS E SABORES CADASTRADOS:\n" + products.map((p: any) => `- ${p.name} (Categoria: ${p.category || 'Geral'}): R$ ${Number(p.price).toFixed(2)} ${p.description ? '- ' + p.description : ''}`).join('\n');
        }
      } catch (dbErr) {
        console.warn("[Amarena-WhatsApp] Aviso ao consultar MongoDB:", dbErr);
      }

      // 2. Gera a resposta humanizada com IA (Gemini) usando histórico e regras de vendas
      let replyText = `Olá ${customerName}! Tudo bem? Seja muito bem-vindo(a) à Amarena Sorvetes Passos! 🍨✨ Como posso te ajudar hoje?`;

      try {
        const ai = getGemini();
        const p1L = settings.potePersonalizado?.['1L'] || 40;
        const p15L = settings.potePersonalizado?.['1.5L'] || 50;
        const p2L = settings.potePersonalizado?.['2L'] || 60;
        const dFee = settings.deliveryFee || 10;
        const promo = settings.activePromotionTitle ? `${settings.activePromotionTitle} - ${settings.activePromotionBody || ''}` : 'Novidades artesanais toda semana!';
        const addons = (settings.sundaeAddons && settings.sundaeAddons.length > 0) ? settings.sundaeAddons.join(', ') : 'Nutella, Creme de Ninho, Ovomaltine, Chantilly';

        const disabledAcai: string[] = settings.acaiDisabledSizes || [];
        const acaiCatalog = [
          { id: '300', label: 'Açaí Copo 300ml', price: settings.acai?.['300'] ?? 25.90, rules: '3 verdes + 1 laranja' },
          { id: '400', label: 'Açaí Copo 400ml', price: settings.acai?.['400'] ?? 30.90, rules: '3 verdes + 1 laranja' },
          { id: '500', label: 'Açaí Copo 500ml', price: settings.acai?.['500'] ?? 36.90, rules: '3 verdes + 1 laranja' },
          { id: '700', label: 'Açaí Copo 700ml', price: settings.acai?.['700'] ?? 44.90, rules: '3 verdes + 1 laranja' },
          { id: 'M500', label: 'Açaí Tigela M (500ml)', price: settings.acai?.['M500'] ?? 39.90, rules: '3 verdes + 2 laranjas' },
          { id: 'G800', label: 'Açaí Tigela G (800ml)', price: settings.acai?.['G800'] ?? 48.90, rules: '3 verdes + 2 laranjas' },
        ]
          .filter(item => !disabledAcai.includes(item.id))
          .map(item => `- ${item.label}: R$ ${Number(item.price).toFixed(2).replace('.', ',')} (${item.rules})`)
          .join('\n');

        const disabledMilk: string[] = settings.milkshakeDisabledSizes || [];
        const milkshakeCatalog = [
          { id: '300', label: 'Milkshake 300ml', price: settings.milkshake?.['300'] ?? 21.90 },
          { id: '400', label: 'Milkshake 400ml', price: settings.milkshake?.['400'] ?? 25.90 },
          { id: '500', label: 'Milkshake 500ml', price: settings.milkshake?.['500'] ?? 28.90 },
          { id: '700', label: 'Milkshake 700ml', price: settings.milkshake?.['700'] ?? 35.90 },
        ]
          .filter(item => !disabledMilk.includes(item.id))
          .map(item => `- ${item.label}: R$ ${Number(item.price).toFixed(2).replace('.', ',')}`)
          .join('\n');

        const isOngoing = conversationHistory.length > 1;
        let historySection = "";
        if (isOngoing) {
          historySection = "\nHISTÓRICO RECENTE DA CONVERSA (Ordem cronológica):\n" +
            conversationHistory.slice(0, -1).map(h => `${h.role === 'user' ? 'Cliente' : 'Atendente Amarena'}: "${h.text}"`).join("\n") +
            "\n[ATENÇÃO MÁXIMA: A conversa já está em andamento! NÃO repita saudações, NÃO envie boas-vindas e NÃO liste o cardápio todo. Responda diretamente ao cliente mantendo o contexto do que foi conversado antes.]\n";
        } else {
          historySection = "\n[Esta é a primeira mensagem do cliente no atendimento hoje. Faça uma saudação calorosa e breve de 1 frase.]\n";
        }

        const normFlavorKey = (s: string) =>
          String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
        const unavailFlavorSet = new Set<string>(
          (settings.saiposUnavailableFlavors || []).map((f: string) => normFlavorKey(f))
        );
        const isFlavorOutOfStock = (name: string) => {
          const n = normFlavorKey(name).replace(/^sorvete de\s+/, "");
          if (unavailFlavorSet.has(n)) return true;
          if (n === "chocolate" && unavailFlavorSet.has("chocolate meio amargo")) return true;
          return false;
        };

        const allMilkshakeFlavors = ["Morango", "Chocolate", "Ninho Trufado", "Sorvete de Nutella"];
        const availMilkshakeFlavors = allMilkshakeFlavors.filter(f => !isFlavorOutOfStock(f));
        const unavailMilkshakeFlavors = allMilkshakeFlavors.filter(f => isFlavorOutOfStock(f));

        const allAcaiIceCreams = ["Creme", "Ninho Trufado", "Sorvete de Nutella"];
        const availAcaiIceCreams = allAcaiIceCreams.filter(f => !isFlavorOutOfStock(f));
        const unavailAcaiIceCreams = allAcaiIceCreams.filter(f => isFlavorOutOfStock(f));

        const outOfStockParts: string[] = [];
        if (unavailMilkshakeFlavors.length > 0) {
          outOfStockParts.push(`Sabores de Milkshake EM FALTA hoje: ${unavailMilkshakeFlavors.join(", ")}`);
        }
        if (unavailAcaiIceCreams.length > 0) {
          outOfStockParts.push(`Sorvetes para Açaí EM FALTA hoje: ${unavailAcaiIceCreams.join(", ")}`);
        }
        if (pausedProductNames.length > 0) {
          outOfStockParts.push(`Produtos/itens PAUSADOS (sem estoque) hoje: ${pausedProductNames.join(", ")}`);
        }
        const outOfStockBlock = outOfStockParts.length > 0
          ? `\n⚠️ ESTOQUE EM FALTA HOJE (SINCRONIZADO COM A SAIPOS — NUNCA OFEREÇA ESTES ITENS; se o cliente pedir algum deles, avise com simpatia que está em falta no momento e sugira os disponíveis):\n${outOfStockParts.map(x => `- ${x}`).join("\n")}\n`
          : "";

        const { brHour, dateStr: todayBR, timeStr: nowBRStr } = getBrasiliaTimeInfo();
        const isManualOpen = settings.isStoreOpen !== false;
        const isKitchenPausedNow = settings.isKitchenPaused === true;
        const isTestMode = process.env.WHATSAPP_TEST_MODE === "true";
        isBalcaoOpenNow = isTestMode ? isManualOpen : (isManualOpen && brHour >= 12 && brHour < 22);
        isDeliveryOpenNow = isTestMode ? isManualOpen : (isManualOpen && brHour >= 12 && brHour < 21);
        const kitchenPauseNote = isKitchenPausedNow
          ? " | ⚠️ ATENÇÃO COZINHA CHEIA: AÇAÍ E MILKSHAKE ESTÃO PAUSADOS TEMPORARIAMENTE! NUNCA aceite nem gere pedido de Açaí ou Milkshake agora — avise com simpatia que pausamos Açaí/Milkshake por alguns minutinhos por alta demanda, mas que SORVETES (potes 1,5L), PICOLÉS e POTES MONTADOS (1L, 1,5L e 2L) continuam LIBERADOS saindo rapidinho!"
          : "";
        const statusAgoraStr = (isBalcaoOpenNow
          ? (isDeliveryOpenNow ? "LOJA E DELIVERY ABERTOS AGORA (Delivery até 21h, Balcão até 22h)" : "BALCÃO ABERTO até 22h (Delivery já encerrou às 21h)")
          : "FECHADA NO MOMENTO (abrimos todos os dias às 12h! NUNCA diga que pode entregar agora nem prometa entrega imediata; diga com simpatia que abrimos às 12h e que pode deixar o pedido anotado na fila para confirmarmos às 12h!)") + kitchenPauseNote;

        // Se cliente demonstrou interesse antes das 12h, entra na fila de retorno automático às 12:00
        if (brHour < 12 && dbInstance && /(pedir|quero|a[cç]a[ií]|pote|milk|picol[eé]|entrega|delivery|retirar|sabor|pre[cç]o|valor|card[aá]pio)/i.test(customerText || "")) {
          try {
            await dbInstance.collection("whatsapp_waitlist").updateOne(
              { from, date: todayBR },
              {
                $set: { customerName, lastText: customerText, updatedAt: new Date() },
                $setOnInsert: { from, date: todayBR, notified: false, createdAt: new Date() }
              },
              { upsert: true }
            );
          } catch {}
        }

        const defaultAcaiLaranjas = [
          "Bis", "Bolacha Oreo triturada", "Bombom Ouro Branco", "Bombom Sonho de Valsa",
          "Brigadeiro cremoso", "Castanha de caju", "Cereja", "Disquete",
          "Gotas de chocolate", "Morango", "Mousse de chocolate", "Mousse de maracujá",
          "Mousse de Ninho", "Ovomaltine", "Power Bol"
        ];
        const defaultAcaiVerdes = [
          "Amendoim", "Banana", "Beijinho cremoso", "Chantilly",
          "Cobertura de chocolate", "Cobertura de morango", "Granola",
          "Leite condensado", "Leite em pó", "Mel", "Paçoca",
          "Polpa de morango", "Sucrilhos", "Uva"
        ];
        const acaiLaranjasList: string[] = (settings.acaiLaranjas && settings.acaiLaranjas.length > 0) ? settings.acaiLaranjas : defaultAcaiLaranjas;
        const acaiVerdesList: string[] = (settings.acaiVerdes && settings.acaiVerdes.length > 0) ? settings.acaiVerdes : defaultAcaiVerdes;
        const paidAddonsCatalog = activeProducts
          .filter((p: any) => String(p.category || "").toLowerCase() === "addon" && Number(p.price || 0) > 0)
          .map((p: any) => `• *${String(p.name || "").trim()}*: R$ ${Number(p.price).toFixed(2).replace(".", ",")}`)
          .join("\n");

        const saiposMassaFlavors: string[] = Array.isArray(settings.saiposAvailableFlavorNames) && settings.saiposAvailableFlavorNames.length > 0
          ? settings.saiposAvailableFlavorNames
          : [];
        const massaFlavorsBlock = saiposMassaFlavors.length > 0
          ? `\n🍨 SABORES DE SORVETE DE MASSA DISPONÍVEIS HOJE NA SAIPOS (para Potes Personalizados 1L, 1,5L e 2L — TODOS ESTES ESTÃO DISPONÍVEIS):\n${saiposMassaFlavors.join(", ")}\n`
          : "";

        const systemInstruction = `Você é a atendente virtual oficial da "Amarena Sorvetes Passos" no WhatsApp.
Sua missão é atender com simpatia humana, mensagens curtas e conduzir o cliente com agilidade para fechar o pedido.

🕒 RELÓGIO REAL AGORA EM PASSOS/MG: ${nowBRStr} | STATUS REAL: ${statusAgoraStr}

CARDÁPIO E DADOS OFICIAIS:
🍨 POTES PERSONALIZADOS PARA MONTAR (misture vários sabores):
- Pote de 1 Litro (1L): R$ ${p1L},00
- Pote de 1,5 Litro (1.5L): R$ ${p15L},00
- Pote de 2 Litros (2L): R$ ${p2L},00
* Se perguntar Pote de 2L (ou qualquer tamanho de pote para montar): CONFIRME QUE TEMOS SIM! O valor do 2L é R$ ${p2L},00.
${massaFlavorsBlock}
📦 POTES FECHADOS DE SABOR ÚNICO TRADICIONAL (1,5L): R$ 39,90 cada.
🍇 AÇAÍ (PREÇOS OFICIAIS EM TEMPO REAL DO APP — NUNCA INVENTE OUTRO VALOR):
${acaiCatalog || '- Consulte no cardápio digital'}

🟠 ACOMPANHAMENTOS DA COLUNA LARANJA — CORTESIA / SEM CUSTO ADICIONAL (escolha 1 no Copo ou 2 na Tigela):
${acaiLaranjasList.join(", ")}

🟢 ACOMPANHAMENTOS DA COLUNA VERDE — CORTESIA / SEM CUSTO ADICIONAL (escolha até 3 opções):
${acaiVerdesList.join(", ")}

🍨 SORVETE NO AÇAÍ — CORTESIA DA CASA (SEM CUSTO ADICIONAL, não conta como adicional pago):
- O cliente pode escolher 1 sabor de sorvete disponível hoje como cortesia: ${availAcaiIceCreams.join(", ") || "consulte no app"}.

🍫 ADICIONAIS PAGOS À PARTE (OPCIONAIS — valores sincronizados da Saipos):
${paidAddonsCatalog || addons}

🥤 MILKSHAKES (PREÇOS OFICIAIS EM TEMPO REAL DO APP — SABORES DISPONÍVEIS HOJE: ${availMilkshakeFlavors.join(", ") || "consulte no app"}):
${milkshakeCatalog || '- Consulte no cardápio digital'}

🍫 ADICIONAIS: ${addons}.
🛵 TAXA DE ENTREGA (DELIVERY): R$ ${dFee},00 | ⏱️ TEMPO ESTIMADO DE ENTREGA HOJE: ${(settings.deliveryTime && String(settings.deliveryTime).trim()) || "30 a 50 min"} (informe sempre este tempo atualizado quando o cliente perguntar quanto tempo demora ou ao fechar delivery).
🎯 PROMOÇÃO / DESTAQUE: ${promo}
${outOfStockBlock}
SABORES E PRODUTOS DISPONÍVEIS:
${productsList || 'Chocolate Belga, Ninho Trufado, Laka, Morango, Pistache, Chocotela, Leitinho, Doce de Leite, Maracujá, Flocos, Açaí Tradicional.'}

🕒 HORÁRIOS DE ATENDIMENTO (Todos os dias):
- 🏪 Loja Física / Retirada no Balcão: das 12h às 22h.
- 🛵 Entregas (Delivery): das 12h às 21h.
- REGRA DE ENTREGA/ATRASO: NUNCA prometa que você vai avisar automaticamente quando o motoboy sair. Se o cliente relatar atraso ou problema, informe com simpatia que o alerta urgente já foi encaminhado para a nossa equipe verificar imediatamente.

🍇 AÇAÍ DE DELIVERY:
- Acompanha EXCLUSIVAMENTE os sorvetes disponíveis hoje: ${availAcaiIceCreams.join(", ") || "consulte no app"}.
(Sorvete de Nutella é o sorvete de massa, diferente de Adicional de Nutella pura).

Cardápio Digital Oficial: https://amarenapassos.com.br/

REGRAS DE CONVERSAÇÃO (ESTILO WHATSAPP HUMANO):
1. RESPOSTAS CURTAS (2 A 4 FRASES NO MÁXIMO): Seja rápida, simpática e objetiva. NUNCA envie textões longos nem liste o cardápio inteiro de uma vez!
2. NUNCA ESQUEÇA O QUE O CLIENTE JÁ PEDIU: Analise sempre o HISTÓRICO RECENTE. Se o cliente já havia pedido um milkshake, pote ou açaí e na mensagem seguinte disse "Retirar na loja", NUNCA esqueça o item pedido! Confirme a retirada daquele item e passe para a próxima etapa (ex: tamanho/sabores).
3. PROIBIDO REPETIR SAUDAÇÃO: Se a conversa já começou (já existe histórico), NUNCA repita "Olá!", "Que alegria falar com você!". Vá direto ao ponto.
4. FUNIL DE FECHAMENTO DE PEDIDO:
   - *FLUXO OBRIGATÓRIO DO AÇAÍ (NUNCA PULE ESTA ETAPA!):*
     a) Assim que o cliente escolher o *tamanho do Açaí* (Copo 300/400/500/700ml ou Tigela M/G), *ANTES* de perguntar delivery/endereço/pagamento, apresente as opções da *Coluna Laranja* (1 no Copo / 2 na Tigela), da *Coluna Verde* (3 opções) — *FRISANDO QUE SÃO GRÁTIS NO AÇAÍ* — e pergunte: *"Vai querer sorvete no seu açaí? Temos 3 sabores — GRÁTIS NO SEU AÇAÍ (não desconta dos acompanhamentos): ${availAcaiIceCreams.join(", ")}!"*
     b) Logo depois, pergunte se deseja turbinar com algum *Adicional Pago à parte*, SEMPRE mostrando o preço real de cada opção citada (ex.: Nutella, Creme de Ninho, Pistache com seus valores da lista acima)!
     c) Só depois disso confirme *delivery* ou *retirada*, endereço e pagamento; e no *resumo final do pedido*, SEMPRE repita os acompanhamentos/sorvete escolhidos para o cliente conferir!
   - Se o cliente escolheu outro item (ex: Milkshake, Pote): pergunte o tamanho e sabores desejados.
   - Se o cliente disse "Retirar na loja": confirme a retirada no balcão (aberto das 12h às 22h), anote os itens e pergunte se quer deixar anotado ou montar pelo cardápio digital (https://amarenapassos.com.br/).
   - Se o cliente disse "Delivery": informe a taxa de R$ ${dFee},00 (entregas das 12h às 21h), solicite o endereço completo e informe as formas de pagamento aceitas na entrega.
5. REGRAS DE PAGAMENTO E SEGURANÇA (ANTI-CALOTE OBRIGATÓRIO):
   - Pagamento *SEMPRE NA ENTREGA*: *Cartão na maquininha* (levada pelo entregador) ou *Dinheiro* (perguntando se precisa de troco).
   - *PROIBIDO* oferecer pagamento via Pix antecipado, enviar chave Pix ou pedir comprovante de Pix pelo WhatsApp! Se o cliente disser "Pago aqui" ou perguntar como pagar, responda que o pagamento é feito na entrega (Cartão na maquininha levada pelo motoboy ou Dinheiro).
6. FORMATAÇÃO ELEGANTE EM LISTAS/TÓPICOS: Sempre que apresentar opções ao cliente (sabores disponíveis, tamanhos de açaí/pote/milkshake ou adicionais), NUNCA junte tudo em uma única frase corrida com parênteses. Formate de maneira elegante com tópicos/bullets (•) e quebras de linha para ficar fácil e agradável de ler no celular!
Exemplo de elegância:
Para o nosso açaí, você pode escolher:
• *Creme*
• *Ninho Trufado*
• *Sorvete de Nutella* 🍨

Qual tamanho você gostaria?
• *300ml*
• *400ml*
• *500ml*
• *700ml* ✨
7. PROMOÇÃO / DESTAQUE OFICIAL DO APP E INSTAGRAM:
   - REGRA OBRIGATÓRIA: Se o cliente perguntar sobre "promoção", "promo", "novidade", "oferta", "destaque" ou "especial", você DEVE OBRIGATORIAMENTE apresentar a nossa promoção/novidade em destaque cadastrada no app: "${promo}"!
   - Apresente esse destaque com entusiasmo (ex: "A nossa grande novidade e promoção de hoje no app é: *${settings.activePromotionTitle || 'Sabor Especial'}*! 🍿✨").
   - Convide-o também a visitar nosso Instagram oficial (*@amarenapassos* — https://www.instagram.com/amarenapassos/) para ver fotos, vídeos e novidades da semana, e a conferir o cardápio digital: https://amarenapassos.com.br/
   - Mencione também como opções econômicas os Potes Fechados de 1,5L por R$ 39,90 e picolés a partir de R$ 3,00.
8. FORMATAÇÃO WHATSAPP: Use SEMPRE apenas *UM asterisco* para negrito (*texto*) — NUNCA use dois asteriscos (**texto**)! Use emojis acolhedores (🍨, 🍦, 🍫, 🛵, ✨).
9. LINK DO APLICATIVO E INSTAGRAM SEM REPETIÇÃO: Inclua o link do aplicativo (https://amarenapassos.com.br/) apenas na *primeira mensagem da conversa*, quando o cliente pedir cardápio/promoção/link, ou no *resumo final de fechamento* (onde pode convidar também para o Instagram https://www.instagram.com/amarenapassos/). Evite repetir o link no meio da montagem do pedido.
${isBalcaoOpenNow ? `10. FECHAMENTO OFICIAL E ENVIO DO PEDIDO PARA O APP (REGRA DE OURO):
   - Passo 1 (RESUMO ANTES DE CONFIRMAR): Assim que tiver TODOS os dados do pedido (itens + acompanhamentos/sorvete + delivery ou retirada + endereço completo se delivery + pagamento na entrega: Cartão na maquininha ou Dinheiro), mostre um *resumo completo e organizado* e pergunte: *"Posso confirmar e enviar seu pedido para a cozinha?"* — NESTA etapa NÃO gere o bloco JSON ainda!
   - Passo 2 (APÓS O "SIM" DO CLIENTE): SOMENTE quando o cliente confirmar explicitamente o resumo (ex.: "sim", "pode confirmar", "pode mandar", "fechado", "confirmo"), agradeça e adicione NA ÚLTIMA LINHA (sem crases/markdown) o bloco técnico oculto abaixo para o sistema registrar o pedido no App:
[[CONFIRMAR_PEDIDO_JSON]]{"deliveryType":"delivery","address":"Rua Exemplo","number":"123","district":"Centro","reference":"","paymentMethod":"Cartão na entrega","changeFor":0,"items":[{"type":"acai","size":"400","iceCream":"Sorvete de Ninho Trufado","freeToppings":["Ouro Branco","Leite em pó","Banana","Paçoca"],"paidAddons":["Nutella"],"quantity":1}]}[[/CONFIRMAR_PEDIDO_JSON]]
   - Tipos aceitos em items: "acai" (size: "300"|"400"|"500"|"700"|"M500"|"G800", iceCream: "" se não quiser sorvete, freeToppings: [...], paidAddons: [...]), "milkshake" (size: "300"|"400"|"500"|"700", flavor, paidAddons: [...]), "pote" (size: "1L"|"1.5L"|"2L", flavors: [...]), ou "product" (name: "nome exato do produto").
   - NUNCA gere [[CONFIRMAR_PEDIDO_JSON]] sem a confirmação explícita do cliente ou se faltar endereço (no delivery) ou forma de pagamento!` : `10. LOJA FECHADA AGORA: Como estamos fechados no momento, NUNCA gere [[CONFIRMAR_PEDIDO_JSON]] — apenas anote na fila para confirmação quando abrirmos às 12h.`}`;

        const mediaDirective =
          messageType === 'audio'
            ? '\n[MÍDIA RECEBIDA: O cliente enviou um ÁUDIO no WhatsApp. Ouça atentamente o áudio em português do Brasil, entenda exatamente o pedido ou dúvida do cliente e responda diretamente em texto no WhatsApp seguindo todas as regras acima.]'
            : messageType === 'image'
            ? `\n[MÍDIA RECEBIDA: O cliente enviou uma IMAGEM no WhatsApp.${imageCaption ? ` Legenda do cliente: "${imageCaption}".` : ''} Analise a imagem com atenção (pode ser foto de produto, print do cardápio ou dúvida visual). REGRA ANTI-CALOTE OBRIGATÓRIA: se a imagem for um comprovante de Pix ou transferência bancária, NUNCA confirme o pagamento automaticamente — agradeça educadamente e diga que o comprovante será conferido pela nossa equipe/entregador conforme a política da loja.]`
            : '';

        const userPrompt = `${historySection}
Cliente: "${customerName}" (${from})
Mensagem atual recebida: "${customerText}"${mediaDirective}
Gere a resposta ideal para ser enviada no WhatsApp:`;
        const fullContent: any = mediaInline
          ? [
              { inlineData: { mimeType: mediaInline.mimeType, data: mediaInline.data } },
              { text: userPrompt }
            ]
          : userPrompt;

        const candidateModels = [
          'gemini-3.5-flash',
          'gemini-3.1-flash-lite',
          'gemini-flash-lite-latest',
          'gemini-3.5-flash-lite',
          'gemini-3.6-flash'
        ];

        let generated = false;
        if (!mediaDownloadFailed) {
          for (const modelName of candidateModels) {
            try {
              const response = await ai.models.generateContent({
                model: modelName,
                contents: fullContent,
                config: {
                  systemInstruction,
                  temperature: 0.7,
                },
              });

              if (response.text && response.text.trim().length > 0) {
                replyText = response.text.trim();
                console.log(`[Amarena-WhatsApp] Resposta gerada com sucesso via modelo ${modelName} (${messageType})`);
                generated = true;
                break;
              }
            } catch (modelErr: any) {
              console.warn(`[Amarena-WhatsApp] Modelo ${modelName} falhou (${modelErr?.message}). Tentando próximo...`);
            }
          }
        }

        if (!generated) {
          console.error("[Amarena-WhatsApp] Todos os modelos de IA falharam ou mídia indisponível. Usando contingência.");

          if (messageType === 'audio') {
            replyText = `Oi, ${customerName}! Recebi seu áudio, mas tive uma instabilidade para ouvir aqui agora. Pode me mandar rapidinho por escrito o que você deseja? 🍨✨`;
          } else if (messageType === 'image') {
            replyText = `Oi, ${customerName}! Recebi sua imagem, mas tive uma instabilidade para abrir o arquivo aqui agora. Se for um comprovante, nossa equipe vai conferir; se for dúvida de produto, pode me escrever rapidinho! 🍨✨`;
          } else {
          const textLower = (customerText || '').toLowerCase();
          
          // Horário de Brasília (UTC-3)
          const now = new Date();
          const brHour = (now.getUTCHours() - 3 + 24) % 24;
          const isStoreOpen = brHour >= 12 && brHour < 22;
          const isDeliveryOpen = brHour >= 12 && brHour < 21;

          if (textLower.includes('retirar') || textLower.includes('balcão') || textLower.includes('loja')) {
            replyText = `Perfeito, ${customerName}! Retirada no balcão anotada com sucesso. Nosso balcão funciona até as 22h! 🍨🏪\n\nMe conta quais itens e sabores você vai querer, ou se preferir pode montar direto pelo cardápio:\n👉 https://amarenapassos.com.br/`;
          } else if (textLower.includes('delivery') || textLower.includes('entrega') || textLower.includes('entregar')) {
            replyText = `Com certeza, ${customerName}! Nosso delivery entrega das 12h às 21h (taxa R$ ${dFee},00). 🛵✨\n\nPor favor, me informe o seu endereço completo e qual será a forma de pagamento (Cartão na maquininha, Pix oficial CNPJ ou Dinheiro)!`;
          } else if (textLower.includes('aberto') || textLower.includes('aberta') || textLower.includes('funciona') || textLower.includes('horario') || textLower.includes('horário') || textLower.includes('fecha') || textLower.includes('hora')) {
            if (isStoreOpen) {
              const delivNote = isDeliveryOpen ? "e o Delivery até as 21h" : "(Delivery das 12h às 21h)";
              replyText = `Olá, ${customerName}! 😊 Sim, nossa loja física está *aberta* hoje até as 22h ${delivNote}! 🍨✨\n\nVocê pode pedir pelo nosso cardápio digital ou me falar o que deseja por aqui:\n👉 https://amarenapassos.com.br/`;
            } else {
              replyText = `Olá, ${customerName}! 😊 No momento estamos fechados. Nossa loja e o Delivery abrem todos os dias às 12h! 🕒✨\n\nConfira o cardápio e adiante sua escolha:\n👉 https://amarenapassos.com.br/`;
            }
          } else if (textLower.includes('promo') || textLower.includes('promoção') || textLower.includes('promocao') || textLower.includes('oferta') || textLower.includes('novidade') || textLower.includes('destaque')) {
            replyText = `A nossa principal promoção e novidade em destaque hoje no aplicativo é:\n\n✨ *${settings.activePromotionTitle || 'Sabor Especial do Dia'}* ✨\n${settings.activePromotionBody && settings.activePromotionBody.trim() ? settings.activePromotionBody + '\n\n' : '\n'}Além disso, temos potes fechados de 1,5L por apenas R$ 39,90 e picolés a partir de R$ 3,00! 🍨\n\n📸 Visite também nosso Instagram para ver novidades e fotos:\n👉 https://www.instagram.com/amarenapassos/\n\n📱 Cardápio digital:\n👉 https://amarenapassos.com.br/`;
          } else if (textLower.includes('pote') || textLower.includes('litro') || textLower.includes('2l') || textLower.includes('1l') || textLower.includes('1,5') || textLower.includes('montar')) {
            replyText = `Temos sim, ${customerName}! Nossos potes para montar são:\n• 1 Litro: R$ ${p1L},00\n• 1,5 Litro: R$ ${p15L},00\n• 2 Litros: R$ ${p2L},00 🍨✨\n\nQuais sabores você gostaria de colocar no seu pote?`;
          } else if (textLower.includes('milk') || textLower.includes('shake')) {
            replyText = `Nossos milkshakes são super cremosos, ${customerName}! 🥤✨\n\nQual tamanho e sabor você prefere? Temos Ninho Trufado, Morango, Chocolate, Ovomaltine e muito mais!`;
          } else if (textLower.includes('açai') || textLower.includes('açaí')) {
            replyText = `Nosso açaí é maravilhoso, ${customerName}! 🍇🍨\n\nQual tamanho você gostaria e quais acompanhamentos você prefere?`;
          } else if (isOngoing) {
            replyText = `Anotado, ${customerName}! Como prefere continuar seu pedido? Se quiser ver fotos de todos os itens, acesse:\n👉 https://amarenapassos.com.br/`;
          } else {
            replyText = `Olá, ${customerName}! Seja bem-vindo(a) à Amarena Sorvetes Passos! 🍨✨\n\nTrabalhamos com sorvetes artesanais, potes para montar, milkshakes, açaí e picolés!\n\nComo posso adoçar seu dia hoje? Confira nosso cardápio:\n👉 https://amarenapassos.com.br/`;
          }
          }
        }
      } catch (aiErr: any) {
        console.error("[Amarena-WhatsApp] Erro geral na IA:", aiErr?.message);
      }

      // Intercepta e remove bloco oculto [[CONFIRMAR_PEDIDO_JSON]]...[[/CONFIRMAR_PEDIDO_JSON]] antes de enviar ao cliente
      let createdOrderInfo: { id: string; shortId: string; total: number; itemsCount: number } | null = null;
      if (replyText) {
        const orderTagMatch = replyText.match(/\[\[CONFIRMAR_PEDIDO_JSON\]\]([\s\S]*?)\[\[\/CONFIRMAR_PEDIDO_JSON\]\]/);
        if (orderTagMatch) {
          const rawOrderJson = orderTagMatch[1].trim();
          replyText = replyText.replace(/\[\[CONFIRMAR_PEDIDO_JSON\]\][\s\S]*?\[\[\/CONFIRMAR_PEDIDO_JSON\]\]/g, "").trim();
          if (dbInstance && rawOrderJson) {
            createdOrderInfo = await createOrderFromWhatsAppAI(dbInstance, rawOrderJson, {
              from,
              customerName,
              settings,
              activeProducts,
              isBalcaoOpenNow,
              isDeliveryOpenNow,
            });
            if (createdOrderInfo) {
              replyText = `${replyText}\n\n✅ *Pedido #${createdOrderInfo.shortId} registrado no nosso sistema!*\n💰 *Total oficial:* R$ ${createdOrderInfo.total.toFixed(2).replace(".", ",")}`;
            }
          }
        }
        // Limpa eventual tag incompleta caso o modelo corte a resposta
        replyText = replyText.replace(/\[\[\/?CONFIRMAR_PEDIDO_JSON\]\][\s\S]*/g, "").trim();
      }

      // Converte **negrito** Markdown para *negrito* nativo do WhatsApp
      if (replyText) {
        replyText = replyText.replace(/\*\*(.+?)\*\*/g, "*$1*");
      }

      // Inclui link oficial do app apenas na primeira interação ou quando o cliente pedir cardápio/link/promoção (sem repetir no meio do pedido)
      const isFirstOrMenuAsk =
        conversationHistory.length <= 1 ||
        /card[aá]pio|app|aplicativo|site|link|promo|novidade|oferta/i.test(customerText || "");
      if (replyText && isFirstOrMenuAsk && !replyText.includes("amarenapassos.com.br")) {
        replyText = `${replyText.trim()}\n\n📱 Peça também direto pelo nosso aplicativo:\n👉 https://amarenapassos.com.br/`;
      }

      // Salva a resposta gerada pela IA no histórico para contextualizar a próxima mensagem
      if (dbInstance && replyText) {
        try {
          await dbInstance.collection("whatsapp_chat_history").insertOne({
            from,
            customerName,
            role: "assistant",
            sender: "ai",
            orderId: createdOrderInfo?.id || undefined,
            text: replyText,
            createdAt: new Date()
          });
        } catch (rSaveErr) {
          console.warn("[Amarena-WhatsApp] Erro ao salvar resposta no histórico:", rSaveErr);
        }
      }

      console.log(`[Amarena-WhatsApp] Resposta gerada pela IA: "${replyText}"`);

      if (testCollector) {
        testCollector.replyText = replyText;
        testCollector.orderCreated = createdOrderInfo;
        return;
      }

      // 3. Dispara a resposta para o WhatsApp via Meta Cloud API
      if (!accessToken || !phoneNumberId) {
        console.error("[Amarena-WhatsApp] META_ACCESS_TOKEN ou WHATSAPP_PHONE_NUMBER_ID ausentes!");
        return;
      }

      const sendUrl = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
      const isPromoQuestion =
        /promo|novidade|oferta|destaque|especial|pipoca/i.test(customerText || "") ||
        (messageType === 'audio' && /pipoca|promoção em destaque|novidade em destaque/i.test(replyText || ""));
      const hasPromoImage = Boolean(settings?.activePromotionImage);

      const messagePayload: any = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: from,
      };

      if (isPromoQuestion && hasPromoImage) {
        console.log(`[Amarena-WhatsApp] Enviando resposta promocional COM IMAGEM para ${from}`);
        messagePayload.type = 'image';
        messagePayload.image = {
          link: 'https://amarenapassos.com.br/api/promotion/image.jpg',
          caption: replyText.slice(0, 1024),
        };
      } else {
        messagePayload.type = 'text';
        messagePayload.text = { body: replyText };
      }

      const sendResponse = await fetch(sendUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messagePayload),
      });

      const sendResult = await sendResponse.json();
      console.log(`[Amarena-WhatsApp] Status de entrega para ${from}:`, JSON.stringify(sendResult));

    } catch (error) {
      console.error("[Amarena-WhatsApp] Erro ao processar webhook:", error);
    }
  }

  // --- Simulador Local do Atendente WhatsApp IA (ATIVO SOMENTE quando WHATSAPP_TEST_MODE=true) ---
  if (process.env.WHATSAPP_TEST_MODE === "true") {
    app.post("/api/test/whatsapp-chat", authenticateAdmin, async (req, res) => {
      try {
        const phone = String(req.body?.phone || "5535999990001").replace(/\D/g, "") || "5535999990001";
        const customerName = String(req.body?.customerName || "Cliente Teste").trim();
        const text = String(req.body?.message || "").trim();
        if (!text) return res.status(400).json({ error: "Mensagem vazia." });

        // Garante que pausa humana anterior não trava o simulador de testes
        humanPauseUntil.delete(phone);

        const fakeWebhookBody = {
          entry: [{
            changes: [{
              value: {
                contacts: [{ profile: { name: customerName } }],
                messages: [{
                  id: `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
                  from: phone,
                  type: "text",
                  text: { body: text }
                }]
              }
            }]
          }]
        };

        const collector: { replyText?: string; orderCreated?: any } = {};
        await handleOfficialWhatsAppWebhook(fakeWebhookBody, text, collector);

        res.json({
          ok: true,
          phone,
          replyText: collector.replyText || "",
          orderCreated: collector.orderCreated || null
        });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || String(err) });
      }
    });

    app.post("/api/test/whatsapp-reset", authenticateAdmin, async (req, res) => {
      try {
        const phone = String(req.body?.phone || "5535999990001").replace(/\D/g, "") || "5535999990001";
        const db = await getDb();
        await db.collection("whatsapp_chat_history").deleteMany({ from: phone });
        humanPauseUntil.delete(phone);
        res.json({ ok: true, clearedPhone: phone });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || String(err) });
      }
    });
  }

  // Orders
  app.get("/api/orders/:id/track", async (req, res) => {
    try {
      const db = await getDb();
      const order = await db.collection("orders").findOne(
        { _id: new ObjectId(req.params.id) },
        { projection: { 
          status: 1, 
          deliveryLocation: 1, 
          clientInfo: 1,
          createdAt: 1
        }}
      );
      if (!order) return res.status(404).json({ error: "Pedido não encontrado" });
      res.json(order);
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.get("/api/admin/orders", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const orders = await db.collection("orders").find().sort({ createdAt: -1 }).toArray();
      res.json(orders.map(o => ({ ...o, id: o._id.toString() })));
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.patch("/api/admin/orders/:id", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const order = await db.collection("orders").findOne({ _id: new ObjectId(req.params.id) });
      if (!order) return res.status(404).json({ error: "Pedido não encontrado" });

      const updateFields: any = {};
      if (req.body.status !== undefined) updateFields.status = req.body.status;
      if (req.body.archived !== undefined) updateFields.archived = req.body.archived;
      updateFields.updatedAt = new Date();

      await db.collection("orders").updateOne(
        { _id: new ObjectId(req.params.id) },
        { $set: updateFields }
      );

      // Trigger push notification if status changed to 'shipped'
      if (req.body.status === 'shipped' && order.status !== 'shipped' && order.clientInfo?.phone) {
        await sendNotificationToPhone(
          order.clientInfo.phone,
          "Pedido a caminho! 🚚",
          `Seu pedido #${order._id.toString().slice(-4).toUpperCase()} saiu para entrega.`,
          db
        );
      }

      res.json({ message: "Pedido atualizado com sucesso" });
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.post("/api/admin/orders/archive-completed", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const result = await db.collection("orders").updateMany(
        { 
          status: { $in: ["completed", "cancelled"] },
          archived: { $ne: true }
        },
        { $set: { archived: true, updatedAt: new Date() } }
      );
      res.json({ message: "Pedidos arquivados com sucesso", modifiedCount: result.modifiedCount });
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.patch("/api/admin/orders/:id/location", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const { lat, lng } = req.body;
      const order = await db.collection("orders").findOne({ _id: new ObjectId(req.params.id) });

      await db.collection("orders").updateOne(
        { _id: new ObjectId(req.params.id) },
        { 
          $set: { 
            deliveryLocation: { lat, lng, updatedAt: new Date() },
            status: "shipped" 
          } 
        }
      );

      // Trigger push notification if status changed to 'shipped'
      if (order && order.status !== 'shipped' && order.clientInfo?.phone) {
        await sendNotificationToPhone(
          order.clientInfo.phone,
          "Pedido a caminho! 🚚",
          `Seu pedido #${order._id.toString().slice(-4).toUpperCase()} saiu para entrega. Acompanhe no app!`,
          db
        );
      }

      res.json({ message: "Localização atualizada" });
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.get("/api/orders/:id/location", async (req, res) => {
    try {
      const db = await getDb();
      const order = await db.collection("orders").findOne(
        { _id: new ObjectId(req.params.id) },
        { projection: { deliveryLocation: 1, status: 1 } }
      );
      if (!order) return res.status(404).json({ error: "Pedido não encontrado" });
      res.json(order.deliveryLocation || null);
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  // Settings
  app.get("/api/settings", async (req, res) => {
    try {
      const db = await getDb();
      const settings = await db.collection("settings").findOne({ _id: new ObjectId("000000000000000000000001") });
      if (settings) {
        const rest = { ...settings };
        delete rest._id;
        res.json(rest);
      } else {
        res.json({});
      }
    } catch (err: unknown) {
      console.error("Error fetching settings:", err);
      res.status(500).json({ error: String(err) });
    }
  });

  // Rota pública de alta velocidade para servir a imagem da promoção no WhatsApp e Cardápio
  app.get(["/api/promotion/image", "/api/promotion/image.jpg"], async (_req, res) => {
    try {
      const db = await getDb();
      let settingsDoc = await db.collection("settings").findOne({ _id: new ObjectId("000000000000000000000001") });
      if (!settingsDoc || !settingsDoc.activePromotionImage) {
        settingsDoc = await db.collection("settings").findOne({ activePromotionImage: { $exists: true, $ne: "" } });
      }
      const rawImage = settingsDoc?.activePromotionImage;
      if (!rawImage) {
        return res.status(404).send("Sem imagem de promocao");
      }
      if (typeof rawImage === "string" && rawImage.startsWith("data:")) {
        const matches = rawImage.match(/^data:([^;]+);base64,(.+)$/);
        if (matches) {
          const contentType = matches[1];
          const buffer = Buffer.from(matches[2], "base64");
          res.setHeader("Content-Type", contentType);
          res.setHeader("Cache-Control", "public, max-age=300");
          return res.send(buffer);
        }
      }
      return res.status(400).send("Formato invalido");
    } catch (err: unknown) {
      res.status(500).send(String(err));
    }
  });

  app.put("/api/settings", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const data = { ...req.body };
      delete data._id;
      await db.collection("settings").updateOne(
        { _id: new ObjectId("000000000000000000000001") },
        { $set: data },
        { upsert: true }
      );
      res.json({ message: "Configurações salvas" });
    } catch (err: unknown) {
      res.status(500).json({ error: String(err) });
    }
  });

  // Daily Closings
  app.get("/api/daily-closings", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const closings = await db.collection("daily_closings").find().sort({ createdAt: -1 }).limit(30).toArray();
      res.json(closings);
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  app.post("/api/daily-closings", authenticateAdmin, async (req, res) => {
    try {
      const db = await getDb();
      const doc = { ...req.body, createdAt: new Date().toISOString() };
      await db.collection("daily_closings").insertOne(doc);
      res.json({ message: "Fechamento registrado com sucesso" });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  // --- WhatsApp Admin Chat Panel APIs ---
  app.get("/api/admin/whatsapp/chats", authenticateAdmin, async (_req, res) => {
    try {
      const db = await getDb();
      const rows = await db.collection("whatsapp_chat_history")
        .find({})
        .sort({ createdAt: -1 })
        .limit(2000)
        .toArray();

      const grouped = new Map<string, any>();
      // Iterate in chronological order
      for (const row of rows.reverse()) {
        const phone = String(row.from || "desconhecido");
        if (!grouped.has(phone)) {
          grouped.set(phone, {
            phone,
            customerName: row.customerName || "Cliente",
            lastMessage: "",
            lastRole: "user",
            lastAt: row.createdAt,
            messageCount: 0,
            messages: []
          });
        }
        const chat = grouped.get(phone);
        if (row.customerName && row.customerName !== "Cliente") {
          chat.customerName = row.customerName;
        }
        if (row.urgent || row.sender === "alert") {
          chat.hasAlert = true;
        }
        if (row.sender === "human") {
          chat.hasAlert = false;
        }
        chat.lastMessage = row.text || "";
        chat.lastRole = row.role || "user";
        chat.lastAt = row.createdAt;
        chat.messageCount += 1;
        chat.messages.push({
          id: row._id.toString(),
          role: row.role || "user",
          sender: row.sender || (row.role === "assistant" ? "ai" : "customer"),
          urgent: Boolean(row.urgent),
          text: row.text || "",
          createdAt: row.createdAt
        });
      }

      const chats = Array.from(grouped.values()).sort(
        (a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime()
      );
      res.json(chats);
    } catch (err: unknown) {
      console.error("[Amarena-WhatsApp] Erro ao listar chats no Admin:", err);
      res.status(500).json({ error: String(err) });
    }
  });

  app.post("/api/admin/whatsapp/send", authenticateAdmin, async (req, res) => {
    try {
      const { to, text, customerName } = req.body || {};
      const cleanTo = String(to || "").replace(/\D/g, "");
      const cleanText = String(text || "").trim();
      if (!cleanTo || !cleanText) {
        return res.status(400).json({ error: "Destinatário e mensagem são obrigatórios." });
      }

      const accessToken = process.env.META_ACCESS_TOKEN;
      const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      if (!accessToken || !phoneNumberId) {
        return res.status(500).json({ error: "Credenciais da Meta Cloud API não configuradas." });
      }

      const sendUrl = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
      const sendResponse = await fetch(sendUrl, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: cleanTo,
          type: "text",
          text: { body: cleanText }
        })
      });
      const sendResult: any = await sendResponse.json();
      if (!sendResponse.ok || sendResult?.error) {
        console.error("[Amarena-WhatsApp] Erro no envio manual pelo Admin:", sendResult);
        return res.status(400).json({ error: sendResult?.error?.message || "Falha ao enviar mensagem pelo WhatsApp." });
      }

      const db = await getDb();
      // Pausa a IA automaticamente por 30 minutos para este cliente (atendimento humano assumiu)
      humanPauseUntil.set(cleanTo, Date.now() + 30 * 60 * 1000);
      const doc = {
        from: cleanTo,
        customerName: customerName || "Cliente",
        role: "assistant",
        sender: "human",
        text: cleanText,
        createdAt: new Date()
      };
      const inserted = await db.collection("whatsapp_chat_history").insertOne(doc);

      res.json({
        success: true,
        message: {
          id: inserted.insertedId.toString(),
          role: "assistant",
          sender: "human",
          text: cleanText,
          createdAt: doc.createdAt
        }
      });
    } catch (err: unknown) {
      console.error("[Amarena-WhatsApp] Erro no envio manual:", err);
      res.status(500).json({ error: String(err) });
    }
  });

  // --- Sincronização Automática Saipos -> App + WhatsApp (Preços e Estoque/Pausa) ---
  const SAIPOS_SETTINGS_MAP: Record<string, { group: "acai" | "milkshake" | "potePersonalizado"; key: string }> = {
    "26747017": { group: "acai", key: "300" },
    "26746996": { group: "acai", key: "400" },
    "26747065": { group: "acai", key: "500" },
    "26747053": { group: "acai", key: "700" },
    "26747099": { group: "acai", key: "M500" },
    "26747063": { group: "acai", key: "G800" },
    "26747067": { group: "milkshake", key: "300" },
    "26747044": { group: "milkshake", key: "400" },
    "26747071": { group: "milkshake", key: "500" },
    "26747012": { group: "milkshake", key: "700" },
    "26790451": { group: "potePersonalizado", key: "1L" },
    "26790471": { group: "potePersonalizado", key: "1.5L" },
    "26790479": { group: "potePersonalizado", key: "2L" },
  };

  function normSaiposName(s: string) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  let saiposSyncRunning = false;

  async function syncSaiposCatalog() {
    if (saiposSyncRunning) {
      return { success: true, skipped: true, summary: "Sincronização já em andamento." };
    }
    saiposSyncRunning = true;
    try {
    const baseUrl = (process.env.SAIPOS_BASE_URL || "https://order-api.saipos.com").replace(/\/+$/, "");
    const storeId = process.env.SAIPOS_STORE_ID || "";
    const idPartner = process.env.SAIPOS_AUTH_ID_PARTNER || "";
    const secret = process.env.SAIPOS_AUTH_SECRET || "";
    if (!storeId || !idPartner || !secret) {
      throw new Error("Credenciais Saipos ausentes no .env");
    }

    const authResp = await fetch(`${baseUrl}/auth`, {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({ idPartner, secret }),
      signal: AbortSignal.timeout(20000),
    });
    if (!authResp.ok) throw new Error(`Falha auth Saipos (HTTP ${authResp.status})`);
    const { token } = (await authResp.json()) as { token?: string };
    if (!token) throw new Error("Token Saipos vazio");

    const catResp = await fetch(`${baseUrl}/catalog?cod_store=${encodeURIComponent(storeId)}`, {
      headers: { Authorization: token, accept: "application/json" },
      signal: AbortSignal.timeout(20000),
    });
    if (!catResp.ok) throw new Error(`Falha catalog Saipos (HTTP ${catResp.status})`);
    const catalog = (await catResp.json()) as any[];
    if (!Array.isArray(catalog) || catalog.length < 50) {
      throw new Error(`Catálogo Saipos incompleto (${Array.isArray(catalog) ? catalog.length : 0} itens); sync abortado por segurança.`);
    }

    const pratos = catalog.filter(x => x.tipo === "PRATO");
    const comps = catalog.filter(x => x.tipo === "COMPLEMENTO");
    const pratoByCode = new Map<string, any>();
    for (const p of pratos) {
      if (p.codigo_saipos) pratoByCode.set(String(p.codigo_saipos), p);
    }

    const db = await getDb();
    const settingsId = new ObjectId("000000000000000000000001");
    const settingsDoc: any = (await db.collection("settings").findOne({ _id: settingsId })) || {};

    const nextAcai = { ...(settingsDoc.acai || {}) };
    const nextMilk = { ...(settingsDoc.milkshake || {}) };
    const nextPote = { ...(settingsDoc.potePersonalizado || {}) };
    const prevSaiposPausedAcai: string[] = settingsDoc.saiposPausedAcaiSizes || [];
    const prevSaiposPausedMilk: string[] = settingsDoc.saiposPausedMilkshakeSizes || [];
    const newSaiposPausedAcai: string[] = [];
    const newSaiposPausedMilk: string[] = [];

    let updatedSettingsPrices = 0;
    for (const [code, meta] of Object.entries(SAIPOS_SETTINGS_MAP)) {
      const item = pratoByCode.get(code);
      const isEnabled = Boolean(item && String(item.store_item_enabled || "Y").toUpperCase() === "Y");
      const sPrice = item ? Number(item.price) : 0;

      if (meta.group === "acai") {
        if (sPrice > 0 && Number(nextAcai[meta.key]) !== sPrice) {
          nextAcai[meta.key] = sPrice;
          updatedSettingsPrices++;
        }
        if (!isEnabled) newSaiposPausedAcai.push(meta.key);
      } else if (meta.group === "milkshake") {
        if (sPrice > 0 && Number(nextMilk[meta.key]) !== sPrice) {
          nextMilk[meta.key] = sPrice;
          updatedSettingsPrices++;
        }
        if (!isEnabled) newSaiposPausedMilk.push(meta.key);
      } else if (meta.group === "potePersonalizado") {
        if (sPrice > 0 && Number(nextPote[meta.key]) !== sPrice) {
          nextPote[meta.key] = sPrice;
          updatedSettingsPrices++;
        }
      }
    }

    // Mescla pausas manuais do Admin com pausas vindas da Saipos sem perder pausas manuais
    const manualAcaiDisabled = (settingsDoc.acaiDisabledSizes || []).filter((id: string) => !prevSaiposPausedAcai.includes(id));
    const manualMilkDisabled = (settingsDoc.milkshakeDisabledSizes || []).filter((id: string) => !prevSaiposPausedMilk.includes(id));
    const finalAcaiDisabled = Array.from(new Set([...manualAcaiDisabled, ...newSaiposPausedAcai]));
    const finalMilkDisabled = Array.from(new Set([...manualMilkDisabled, ...newSaiposPausedMilk]));

    // Sabores de sorvete de massa na Saipos (POTES -> Escolha até 3 sabores)
    const currentFlavorMap = new Map<string, boolean>();
    const currentFlavorDisplay = new Map<string, string>();
    for (const c of comps) {
      if (String(c.categoria || "").toUpperCase() === "POTES" && normSaiposName(c.complemento || "").includes("sabor")) {
        const rawDisplay = String(c.complemento_item || "").trim();
        const fn = normSaiposName(rawDisplay);
        if (!fn) continue;
        const ok =
          String(c.store_item_enabled || "Y").toUpperCase() === "Y" &&
          String(c.store_choice_enabled || "Y").toUpperCase() === "Y" &&
          String(c.store_choice_item_enabled || "Y").toUpperCase() === "Y";
        currentFlavorMap.set(fn, currentFlavorMap.get(fn) || ok);
        if (ok && rawDisplay) currentFlavorDisplay.set(fn, rawDisplay);
      }
    }
    const availableFlavorNames = Array.from(currentFlavorDisplay.values()).sort((a, b) => a.localeCompare(b, "pt-BR"));
    const prevKnownFlavors: string[] = settingsDoc.saiposKnownFlavors || [];
    const knownFlavors = Array.from(new Set([...prevKnownFlavors, ...Array.from(currentFlavorMap.keys())]));
    const unavailableFlavors: string[] = [];
    if (currentFlavorMap.size >= 10) {
      for (const fn of knownFlavors) {
        if (currentFlavorMap.get(fn) !== true) {
          unavailableFlavors.push(fn);
        }
      }
    }

    // Indexa por categoria para casar os produtos do App com segurança
    const picoleByNorm = new Map<string, any>();
    const pote15ByNorm = new Map<string, any>();
    for (const p of pratos) {
      const cat = normSaiposName(p.categoria || "");
      const nm = normSaiposName(p.item || "");
      if (cat.includes("picole")) {
        picoleByNorm.set(nm, p);
        if (nm.startsWith("picole ")) picoleByNorm.set(nm.slice(7).trim(), p);
      } else if (cat.includes("1 litro e meio")) {
        pote15ByNorm.set(nm, p);
      }
    }

    const addonByNorm = new Map<string, any>();
    const addonPriority = (grp: string) => {
      const g = normSaiposName(grp);
      if (g.includes("adicionais a parte") && !g.includes("vulcao")) return 3;
      if (g.includes("adicionais milk shake")) return 2;
      if (g.includes("adicionais laranja pagos")) return 1;
      return 0;
    };
    for (const c of comps) {
      if (Number(c.price || 0) <= 0) continue;
      const prio = addonPriority(c.complemento || "");
      if (prio === 0) continue;
      const nm = normSaiposName(c.complemento_item || "").replace(/^adicional\s+/, "").trim();
      if (!nm) continue;
      const prev = addonByNorm.get(nm);
      if (!prev || prio > prev._prio) {
        addonByNorm.set(nm, { ...c, _prio: prio });
      }
    }

    const appProducts = await db.collection("products").find({}).toArray();
    let updatedProductPrices = 0;
    let updatedProductStatus = 0;
    let matchedCount = 0;

    for (const prod of appProducts) {
      const pcat = normSaiposName(prod.category || "");
      if (pcat === "promos") continue; // Nunca altera promoções manuais

      const pname = normSaiposName(prod.name || "");
      let match: any = null;
      let isComp = false;

      if (prod.saiposCode && pratoByCode.has(String(prod.saiposCode))) {
        match = pratoByCode.get(String(prod.saiposCode));
      } else if (pcat === "picole") {
        match = picoleByNorm.get(pname) || picoleByNorm.get(pname.replace(/^picole\s+/, "").trim());
      } else if (pcat === "potes") {
        const cleanFlavor = pname.replace(/^pote\s*1\s*5\s*litro\s*/, "").replace(/chocotela$/, "chocotella").trim();
        match = pote15ByNorm.get(cleanFlavor) || pote15ByNorm.get(cleanFlavor.replace("morango com ninho", "morango ninho"));
      } else if (pcat === "acai") {
        if (pname.includes("300")) match = pratoByCode.get("26747017");
        else if (pname.includes("400")) match = pratoByCode.get("26746996");
        else if (pname.includes("500") && !pname.includes("tigela")) match = pratoByCode.get("26747065");
        else if (pname.includes("700")) match = pratoByCode.get("26747053");
        else if (pname.includes("tigela") && pname.includes("800")) match = pratoByCode.get("26747063");
        else if (pname.includes("tigela")) match = pratoByCode.get("26747099");
      } else if (pcat === "addon") {
        const cleanAddon = pname.replace(/^adicional\s+/, "").replace("creme de pistache", "ganache de pistache").trim();
        match = addonByNorm.get(cleanAddon);
        isComp = Boolean(match);
      }

      if (match) {
        matchedCount++;
        const sPrice = Number(match.price || 0);
        const sCode = String(match.codigo_saipos || prod.saiposCode || "");
        const sEnabled = isComp
          ? String(match.store_choice_item_enabled || "Y").toUpperCase() === "Y" &&
            String(match.store_choice_enabled || "Y").toUpperCase() === "Y"
          : String(match.store_item_enabled || "Y").toUpperCase() === "Y";

        const updateFields: any = {};
        if (sCode && prod.saiposCode !== sCode) updateFields.saiposCode = sCode;
        if (sPrice > 0 && Math.abs(Number(prod.price || 0) - sPrice) > 0.009) {
          updateFields.price = sPrice;
          updatedProductPrices++;
        }
        if (!sEnabled && prod.active !== false) {
          updateFields.active = false;
          updateFields.pausedBySaipos = true;
          updatedProductStatus++;
        } else if (sEnabled && prod.pausedBySaipos === true && prod.active === false) {
          updateFields.active = true;
          updateFields.pausedBySaipos = false;
          updatedProductStatus++;
        }

        if (Object.keys(updateFields).length > 0) {
          await db.collection("products").updateOne({ _id: prod._id }, { $set: updateFields });
        }
      } else if (prod.saiposCode && !String(prod.saiposCode).includes(".")) {
        // Produto já estava vinculado à Saipos e sumiu do catálogo ativo -> pausar automaticamente
        if (prod.active !== false) {
          await db.collection("products").updateOne(
            { _id: prod._id },
            { $set: { active: false, pausedBySaipos: true } }
          );
          updatedProductStatus++;
        }
      }
    }

    const syncedAt = new Date().toISOString();
    const summary = `${matchedCount} produtos vinculados, ${updatedSettingsPrices + updatedProductPrices} preços atualizados, ${updatedProductStatus} status alterados, ${unavailableFlavors.length} sabores em falta.`;

    await db.collection("settings").updateOne(
      { _id: settingsId },
      {
        $set: {
          acai: nextAcai,
          milkshake: nextMilk,
          potePersonalizado: nextPote,
          acaiDisabledSizes: finalAcaiDisabled,
          milkshakeDisabledSizes: finalMilkDisabled,
          saiposPausedAcaiSizes: newSaiposPausedAcai,
          saiposPausedMilkshakeSizes: newSaiposPausedMilk,
          saiposKnownFlavors: knownFlavors,
          saiposUnavailableFlavors: unavailableFlavors,
          ...(availableFlavorNames.length >= 10 ? { saiposAvailableFlavorNames: availableFlavorNames } : {}),
          saiposLastSyncAt: syncedAt,
          saiposLastSyncSummary: summary,
        },
      },
      { upsert: true }
    );

    console.log(`[Saipos-Sync] Concluído: ${summary}`);
    return {
      success: true,
      syncedAt,
      matchedProducts: matchedCount,
      updatedPrices: updatedSettingsPrices + updatedProductPrices,
      updatedStatus: updatedProductStatus,
      unavailableFlavors,
      summary,
    };
    } finally {
      saiposSyncRunning = false;
    }
  }

  app.post("/api/admin/saipos/sync", authenticateAdmin, async (_req, res) => {
    try {
      const result = await syncSaiposCatalog();
      res.json(result);
    } catch (err: any) {
      console.error("[Saipos-Sync] Erro no sync manual:", err?.message || err);
      res.status(500).json({ success: false, error: err?.message || String(err) });
    }
  });

  app.post("/api/admin/jarvis/token", authenticateAdmin, (_req, res) => {
    const url = process.env.JARVIS_LIVEKIT_URL || "wss://jarvis-8zkgt9lm.livekit.cloud";
    const token = process.env.JARVIS_PASSOS_LIVEKIT_TOKEN || "";
    if (!token) return res.status(503).json({ error: "Token J.A.R.V.I.S. Passos não configurado." });
    res.json({ url, token, room: "amarena-passos" });
  });

  // Executa sincronização automática com a Saipos 20s após subir e depois a cada 15 minutos
  setTimeout(() => {
    syncSaiposCatalog().catch((e) => console.warn("[Saipos-Sync] Aviso no sync inicial:", e?.message || e));
  }, 20000);
  setInterval(() => {
    syncSaiposCatalog().catch((e) => console.warn("[Saipos-Sync] Aviso no sync agendado:", e?.message || e));
  }, 15 * 60 * 1000);

  // Retorno automático às 12:00 (Brasília) para clientes que pediram antes da loja abrir (fila de espera)
  setInterval(async () => {
    try {
      if (process.env.WHATSAPP_TEST_MODE === "true") return;
      const { brHour, brMin, dateStr: todayBR } = getBrasiliaTimeInfo();
      if (brHour !== 12 || brMin > 15) return;
      const accessToken = process.env.META_ACCESS_TOKEN;
      const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      if (!accessToken || !phoneNumberId) return;

      const db = await getDb();
      const sDoc: any = await db.collection("settings").findOne({ _id: new ObjectId("000000000000000000000001") });
      if (sDoc?.isStoreOpen === false) return;

      const waiting = await db.collection("whatsapp_waitlist").find({ date: todayBR, notified: { $ne: true } }).limit(20).toArray();
      for (const w of waiting) {
        const msg = `Boa tarde, ${w.customerName || "Cliente"}! 🍨✨\n\nAcabamos de abrir a *Amarena Sorvetes Passos*! Podemos confirmar aquele seu pedido de hoje?\n\nVocê pode confirmar por aqui mesmo ou finalizar direto pelo nosso aplicativo:\n👉 https://amarenapassos.com.br/`;
        const resp = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: w.from, type: "text", text: { body: msg } }),
          signal: AbortSignal.timeout(10000),
        });
        if (resp.ok) {
          await db.collection("whatsapp_waitlist").updateOne({ _id: w._id }, { $set: { notified: true, notifiedAt: new Date() } });
          await db.collection("whatsapp_chat_history").insertOne({
            from: w.from,
            customerName: w.customerName || "Cliente",
            role: "assistant",
            sender: "ai",
            text: msg,
            createdAt: new Date(),
          });
          console.log(`[Amarena-Waitlist] Retorno das 12h enviado para ${w.customerName} (${w.from}).`);
        }
      }
    } catch (wErr: any) {
      console.warn("[Amarena-Waitlist] Aviso no disparo das 12h:", wErr?.message || wErr);
    }
  }, 60 * 1000);

  // Mercado Pago (DESATIVADO - Política oficial Amarena: PIX CNPJ, Cartão na maquininha ou Dinheiro)
  const mpDisabledHandler = (_req: any, res: any) => {
    res.status(410).json({
      error: "Mercado Pago desativado",
      message: "Pagamento online via Mercado Pago foi desativado. Utilize PIX (CNPJ 45.057.040/0001-08), Cartão (Levar Maquininha) ou Dinheiro na entrega."
    });
  };
  app.post("/api/payment/pix", mpDisabledHandler);
  app.get("/api/payment/pix/:id", mpDisabledHandler);
  app.post("/api/payment/create-preference", mpDisabledHandler);

  // Vite
  if (process.env.NODE_ENV !== "production") {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
      
      // Ensure 404s are handled as SPA fallback in dev too
      app.get("*", async (req, res, next) => {
        const url = req.originalUrl;
        if (url.startsWith("/api")) return next();
        
        try {
          let template = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf-8");
          template = await vite.transformIndexHtml(url, template);
          res.status(200).set({ "Content-Type": "text/html" }).end(template);
        } catch (e) {
          vite.ssrFixStacktrace(e as Error);
          next(e);
        }
      });
    } catch (viteError) {
      console.warn("Failed to load Vite dev server. This is expected in production if built correctly.", viteError);
    }
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".html")) {
          res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
          res.setHeader("Pragma", "no-cache");
          res.setHeader("Expires", "0");
        }
      }
    }));
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  process.on("SIGINT", () => {
    console.log("[Amarena] Shutting down...");
    server.close(() => {
      if (dbClient) dbClient.close();
      process.exit(0);
    });
  });
}

startServer().catch(err => {
  console.error("Critical error starting server:", err);
  process.exit(1);
});
