import fetch from "node-fetch"; // or use native fetch in node 18+

// Configurações da Loja Saipos (lidas dinamicamente das variáveis de ambiente após dotenv.config())
function getSaiposConfig() {
  return {
    publicKey: process.env.SAIPOS_PUBLIC_KEY || "",
    storeId: process.env.SAIPOS_STORE_ID || "",
    partnerId: process.env.SAIPOS_PARTNER_ID || "",
    baseUrl: process.env.SAIPOS_BASE_URL || "https://order-api.saipos.com",
    authIdPartner: process.env.SAIPOS_AUTH_ID_PARTNER || "",
    authSecret: process.env.SAIPOS_AUTH_SECRET || "",
  };
}
export const SAIPOS_CONFIG = getSaiposConfig();

// Variável para guardar o token em memória (evita fazer login a cada pedido)
let cachedToken: string | null = null;
let tokenExpiresAt: number | null = null;

/**
 * Função para autenticar na Saipos e pegar o Bearer Token automaticamente
 */
async function getSaiposToken(): Promise<string> {
  const cfg = getSaiposConfig();
  // Se o token existe e ainda é válido (dando 5 minutos de margem de segurança)
  if (cachedToken && tokenExpiresAt && Date.now() < tokenExpiresAt - 5 * 60 * 1000) {
    return cachedToken;
  }

  console.log(`[Saipos] Gerando novo token de autenticação (${cfg.baseUrl}, loja ${cfg.storeId})...`);
  const response = await fetch(`${cfg.baseUrl}/auth`, {
    method: "POST",
    headers: {
      "accept": "application/json",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      idPartner: cfg.authIdPartner,
      secret: cfg.authSecret
    })
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("[Saipos] Erro ao autenticar:", err);
    throw new Error("Falha na autenticação da Saipos: " + err);
  }

  const data = await response.json() as { token: string };
  cachedToken = data.token;
  
  // Vamos assumir que o token dura 24h caso a API não retorne a expiração
  tokenExpiresAt = Date.now() + 24 * 60 * 60 * 1000; 
  console.log("[Saipos] Novo token gerado com sucesso!");
  
  return cachedToken;
}

/**
 * Função esqueleto para enviar um pedido para a Saipos.
 * Assim que tivermos a documentação oficial da estrutura do JSON (payload),
 * vamos ajustar o mapeamento abaixo.
 */
export async function sendOrderToSaipos(orderData: any) {
  try {
    const cfg = getSaiposConfig();
    const isDelivery = orderData.clientInfo?.deliveryType === 'delivery';

    // Trava absoluta: modo teste NUNCA pode enviar para a loja real de Passos (74252)
    if (process.env.WHATSAPP_TEST_MODE === "true" && String(cfg.storeId) === "74252") {
      console.error("[Saipos-GUARD] BLOQUEADO: modo teste não pode enviar pedidos para a loja real 74252!");
      return { success: false, blocked: true };
    }

    if (process.env.SAIPOS_DRY_RUN === "true") {
      console.log("[Saipos-DRY-RUN] MODO TESTE ATIVO — pedido NAO enviado para a cozinha/Saipos:", JSON.stringify({
        order_id: orderData.id || orderData._id?.toString(),
        mode: isDelivery ? "DELIVERY" : "TAKEOUT",
        total: orderData.total,
        customer: orderData.clientInfo?.name || "Cliente Teste",
        items: (orderData.items || []).map((i: any) => `${i.quantity}x ${i.name} (R$ ${i.price})`),
        payment: orderData.paymentMethod
      }));
      return { success: true, dryRun: true };
    }

    console.log("[Saipos] Preparando envio de pedido para a integração...");

    const token = await getSaiposToken();

    const rawPhone = String(orderData.clientInfo?.phone || "").replace(/\D/g, "");
    const cleanPhone = (rawPhone.length >= 12 && rawPhone.startsWith("55")) ? rawPhone.slice(2) : rawPhone;
    const isCash = /dinheiro|cash/i.test(String(orderData.paymentMethod || ""));
    const changeVal = isCash ? Number(orderData.changeFor || 0) : 0;
    const payObs = isCash
      ? (changeVal > 0 ? `DINHEIRO (TROCO P/ R$ ${changeVal.toFixed(2).replace(".", ",")})` : "DINHEIRO")
      : "LEVAR MAQUININHA";
    const deliveryObs = isDelivery ? "Entrega feita pela AMARENA-PASSOS" : "Retirada na AMARENA-PASSOS";
    const originObs = orderData.source === "whatsapp_ia" ? "Agente WhatsApp IA" : "App Amarena";
    const builtNotes = [payObs, deliveryObs, originObs].join(" | ");

    // Mapeamento baseado na documentação oficial da Saipos
    const saiposPayload = {
      order_id: orderData.id || orderData._id?.toString(),
      display_id: orderData.id ? orderData.id.toString().substring(0, 5) : orderData._id?.toString().substring(0, 5),
      cod_store: cfg.storeId,
      created_at: new Date().toISOString(),
      notes: builtNotes,
      total_amount: orderData.total,
      total_discount: 0,
      total_increase: 0,
      customer: {
        id: cleanPhone || "-1",
        name: orderData.clientInfo?.name || "Cliente sem nome",
        phone: cleanPhone || "00000000000",
      },
      order_method: {
        mode: isDelivery ? "DELIVERY" : "TAKEOUT",
        ...(isDelivery ? {
          delivery_by: "RESTAURANT",
          delivery_fee: orderData.deliveryFee || 0,
        } : {}),
        scheduled: false
      },
      ...(isDelivery ? {
        delivery_address: {
          country: "BR",
          state: "MG",
          city: "Passos",
          district: orderData.clientInfo?.district || "Centro",
          street_name: orderData.clientInfo?.address || "Endereço não informado",
          street_number: orderData.clientInfo?.number || "S/N",
          postal_code: orderData.clientInfo?.cep || "37900-000"
        }
      } : {}),
      items: (orderData.items || []).map((item: any) => ({
        integration_code: item.id || Math.random().toString(36).substring(7),
        desc_item: item.name,
        quantity: item.quantity,
        unit_price: item.price,
        notes: item.options?.join(", ") || "",
        choice_items: [] // Opcionais se tiver
      })),
      payment_types: [
        {
          code: isCash ? "DIN" : "CRE",
          type: "OFFLINE",
          amount: orderData.total,
          change_for: changeVal,
          complement: ""
        }
      ]
    };

    console.log(`[Saipos] Disparando requisição para ${cfg.baseUrl}/order (loja ${cfg.storeId})...`);
    
    const response = await fetch(`${cfg.baseUrl}/order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": token 
      },
      body: JSON.stringify(saiposPayload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[Saipos] Falha ao enviar pedido:", errorText);
      throw new Error("Erro na API da Saipos: " + errorText);
    }

    const data = await response.json();
    console.log("[Saipos] Pedido enviado com sucesso! Retorno da Saipos:", data);
    return data;


  } catch (error) {
    console.error("[Saipos] Erro na função sendOrderToSaipos:", error);
    // Não vamos estourar o erro no começo para não quebrar a venda original
    return { success: false, error }; 
  }
}
