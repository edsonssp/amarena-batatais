import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  MessageCircle,
  Search,
  Send,
  RefreshCw,
  ArrowDown,
  Bot,
  User,
  Phone,
  Lock,
  Unlock,
  ChevronLeft,
  ExternalLink,
  AlertTriangle
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  sender?: 'customer' | 'ai' | 'human' | 'alert';
  urgent?: boolean;
  text: string;
  createdAt: string;
}

interface ChatThread {
  phone: string;
  customerName: string;
  lastMessage: string;
  lastRole: 'user' | 'assistant';
  lastAt: string;
  messageCount: number;
  hasAlert?: boolean;
  messages: ChatMessage[];
}

interface Props {
  showToast: (msg: string) => void;
  standalone?: boolean;
}

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 13 && digits.startsWith('55')) {
    return `(${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(9)}`;
  }
  if (digits.length === 12 && digits.startsWith('55')) {
    return `(${digits.slice(2, 4)}) ${digits.slice(4, 8)}-${digits.slice(8)}`;
  }
  return raw;
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
    if (sameDay) {
      return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  } catch {
    return '';
  }
}

export const AdminWhatsAppChat: React.FC<Props> = ({ showToast, standalone = false }) => {
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [isTestMode, setIsTestMode] = useState(false);
  const [simText, setSimText] = useState('');
  const [simSending, setSimSending] = useState(false);
  const [simLastOrder, setSimLastOrder] = useState<{ shortId: string; total: number } | null>(null);

  // Trava de Leitura Inteligente (Smart Scroll)
  const [scrollLockedManual, setScrollLockedManual] = useState(false);
  const [hasUnreadBelow, setHasUnreadBelow] = useState(false);
  const [isUserScrolledUp, setIsUserScrolledUp] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef<boolean>(true);
  const lastSignatureRef = useRef<string>('');
  const prevActiveLastMsgIdRef = useRef<string | null>(null);
  const prevSelectedPhoneRef = useRef<string | null>(null);

  const activeChat = chats.find((c) => c.phone === selectedPhone) || null;

  const scrollToBottom = (smooth = true) => {
    const el = messagesContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto'
    });
    isNearBottomRef.current = true;
    setIsUserScrolledUp(false);
    setHasUnreadBelow(false);
  };

  const handleScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 110;
    isNearBottomRef.current = nearBottom;
    setIsUserScrolledUp(!nearBottom);
    if (nearBottom) {
      setHasUnreadBelow(false);
    }
  };

  const fetchChats = async (manual = false) => {
    try {
      const token = localStorage.getItem('amarena_admin_token');
      const res = await axios.get<ChatThread[]>('/api/admin/whatsapp/chats', {
        headers: { Authorization: `Bearer ${token}` },
        params: { _t: Date.now() }
      });
      const data = Array.isArray(res.data) ? res.data : [];

      // Só atualiza o estado se realmente houve mudança (evita piscar e resetar leitura)
      const signature = data
        .map((c) => `${c.phone}:${c.messageCount}:${c.messages[c.messages.length - 1]?.id || ''}`)
        .join('|');

      if (signature !== lastSignatureRef.current || manual) {
        lastSignatureRef.current = signature;
        setChats(data);
        if (!selectedPhone && data.length > 0 && window.innerWidth >= 768) {
          setSelectedPhone(data[0].phone);
        }
      }
      if (manual) {
        showToast('Conversas atualizadas!');
      }
    } catch (err: any) {
      if (manual) {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          showToast('Sessão expirada! Saia e entre novamente no Admin.');
        } else {
          showToast('Erro ao carregar conversas do WhatsApp.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChats(false);
    const interval = setInterval(() => {
      fetchChats(false);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    axios.get('/api/health').then((r) => {
      if (r.data?.testMode === true) setIsTestMode(true);
    }).catch(() => {});
  }, []);

  const handleSimulateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simText.trim() || simSending) return;
    const msg = simText.trim();
    setSimSending(true);
    try {
      const token = localStorage.getItem('amarena_admin_token');
      const res = await axios.post(
        '/api/test/whatsapp-chat',
        { phone: '5535999990001', customerName: 'Cliente Teste (Simulador)', message: msg },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSimText('');
      setSelectedPhone('5535999990001');
      await fetchChats(true);
      setTimeout(() => scrollToBottom(true), 80);
      if (res.data?.orderCreated) {
        setSimLastOrder(res.data.orderCreated);
        showToast(`Pedido #${res.data.orderCreated.shortId} gerado no App (R$ ${Number(res.data.orderCreated.total).toFixed(2)})!`);
      }
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Erro no simulador de teste.');
    } finally {
      setSimSending(false);
    }
  };

  const handleResetSimulator = async () => {
    try {
      const token = localStorage.getItem('amarena_admin_token');
      await axios.post(
        '/api/test/whatsapp-reset',
        { phone: '5535999990001' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSimLastOrder(null);
      await fetchChats(true);
      showToast('Conversa do simulador limpa!');
    } catch {
      showToast('Erro ao limpar conversa de teste.');
    }
  };

  // Controle inteligente de rolagem quando troca de conversa ou chega mensagem nova
  useEffect(() => {
    if (!activeChat) {
      prevActiveLastMsgIdRef.current = null;
      prevSelectedPhoneRef.current = null;
      return;
    }

    const lastMsg = activeChat.messages[activeChat.messages.length - 1];
    const lastMsgId = lastMsg?.id || null;
    const switchedConversation = prevSelectedPhoneRef.current !== activeChat.phone;

    if (switchedConversation) {
      prevSelectedPhoneRef.current = activeChat.phone;
      prevActiveLastMsgIdRef.current = lastMsgId;
      setHasUnreadBelow(false);
      // Ao abrir uma conversa diferente, posiciona no final uma única vez
      setTimeout(() => scrollToBottom(false), 30);
      return;
    }

    // Mesma conversa: só reage se chegou uma mensagem realmente nova
    if (lastMsgId && lastMsgId !== prevActiveLastMsgIdRef.current) {
      prevActiveLastMsgIdRef.current = lastMsgId;
      if (isNearBottomRef.current && !scrollLockedManual) {
        setTimeout(() => scrollToBottom(true), 40);
      } else {
        // Usuário está lendo mensagens acima ou travou a rolagem: NÃO puxa a tela!
        setHasUnreadBelow(true);
      }
    }
  }, [activeChat, scrollLockedManual]);

  const handleSendManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !replyText.trim() || sending) return;
    const textToSend = replyText.trim();
    try {
      setSending(true);
      const token = localStorage.getItem('amarena_admin_token');
      const res = await axios.post(
        '/api/admin/whatsapp/send',
        {
          to: activeChat.phone,
          customerName: activeChat.customerName,
          text: textToSend
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.success && res.data?.message) {
        const newMsg: ChatMessage = res.data.message;
        setChats((prev) =>
          prev.map((c) =>
            c.phone === activeChat.phone
              ? {
                  ...c,
                  lastMessage: newMsg.text,
                  lastRole: 'assistant',
                  lastAt: newMsg.createdAt,
                  hasAlert: false,
                  messageCount: c.messageCount + 1,
                  messages: [...c.messages, newMsg]
                }
              : c
          )
        );
        setReplyText('');
        showToast('Enviada! IA pausada por 30 min nesta conversa.');
        setTimeout(() => scrollToBottom(true), 40);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Erro ao enviar mensagem pelo WhatsApp.';
      showToast(msg);
    } finally {
      setSending(false);
    }
  };

  const filteredChats = chats.filter((c) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      c.customerName.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.lastMessage.toLowerCase().includes(q)
    );
  });

  return (
    <div className={`animate-in fade-in slide-in-from-right-4 duration-300 flex flex-col ${standalone ? 'h-full' : 'h-[calc(100vh-5rem)]'}`}>
      <div className={`flex flex-wrap items-center justify-between gap-3 ${standalone ? 'mb-3 px-1' : 'mb-5'}`}>
        <div>
          <h2 className={`${standalone ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'} font-display font-bold text-stone-800 uppercase tracking-tight flex items-center gap-3`}>
            <span className="w-10 h-10 rounded-2xl bg-amarena-green/15 text-amarena-green flex items-center justify-center">
              <MessageCircle size={22} />
            </span>
            Conversas WhatsApp
          </h2>
          {!standalone && (
            <p className="text-xs text-stone-500 mt-1">
              Histórico dos últimos 7 dias • Rolagem inteligente • Pausa automática da IA (30 min) ao responder manual
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {standalone ? (
            <button
              type="button"
              onClick={() => { window.location.hash = '#admin'; window.location.reload(); }}
              className="px-3.5 py-2.5 rounded-2xl bg-white border border-stone-200 text-stone-700 font-bold text-xs hover:bg-stone-50 flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <ChevronLeft size={14} />
              Admin
            </button>
          ) : (
            <button
              type="button"
              onClick={() => window.open('/#whatsapp', 'AmarenaWhatsApp', 'width=1160,height=780')}
              title="Abrir o Chat WhatsApp em uma janela dedicada (Windows / Celular)"
              className="px-4 py-2.5 rounded-2xl bg-amarena-green text-white font-bold text-xs hover:brightness-105 flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <ExternalLink size={14} />
              Abrir em Janela
            </button>
          )}
          <button
            type="button"
            onClick={() => fetchChats(true)}
            className="px-4 py-2.5 rounded-2xl bg-white border border-stone-200 text-stone-700 font-bold text-xs hover:bg-stone-50 flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <RefreshCw size={14} />
            Atualizar
          </button>
        </div>
      </div>

      {isTestMode && (
        <form
          onSubmit={handleSimulateCustomer}
          className="mb-4 p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-200 flex flex-wrap items-center gap-2.5"
        >
          <span className="px-2.5 py-1 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black uppercase tracking-wider">
            🧪 Modo Teste Local
          </span>
          <input
            type="text"
            value={simText}
            onChange={(e) => setSimText(e.target.value)}
            disabled={simSending}
            placeholder="Digite como CLIENTE no WhatsApp (ex: Quero um açaí de 400ml...)"
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-xs font-medium text-stone-800 focus:outline-none focus:border-amarena-green"
          />
          <button
            type="submit"
            disabled={simSending || !simText.trim()}
            className="px-4 py-2 rounded-xl bg-amarena-green text-white font-bold text-xs hover:brightness-105 disabled:opacity-50 cursor-pointer"
          >
            {simSending ? 'IA respondendo...' : 'Simular Cliente'}
          </button>
          <button
            type="button"
            onClick={handleResetSimulator}
            className="px-3 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-xs hover:bg-amber-100 cursor-pointer"
          >
            Limpar Teste
          </button>
          {simLastOrder && (
            <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
              ✅ Pedido #{simLastOrder.shortId} gerado (R$ {Number(simLastOrder.total).toFixed(2)}) — veja na aba Pedidos!
            </span>
          )}
        </form>
      )}

      <div className="flex-1 min-h-0 bg-white rounded-[32px] border border-stone-200/80 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Lista de Conversas (Esquerda) */}
        <div
          className={`md:col-span-4 border-r border-stone-100 flex flex-col min-h-0 ${
            activeChat ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-stone-100 bg-stone-50/60">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Buscar cliente ou telefone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm outline-none focus:border-amarena-green"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
            {loading ? (
              <div className="p-10 text-center text-stone-400 text-sm">Carregando conversas...</div>
            ) : filteredChats.length === 0 ? (
              <div className="p-10 text-center text-stone-400 text-sm">
                Nenhuma conversa registrada nos últimos 7 dias.
              </div>
            ) : (
              filteredChats.map((chat) => {
                const isSelected = chat.phone === selectedPhone;
                return (
                  <button
                    key={chat.phone}
                    type="button"
                    onClick={() => setSelectedPhone(chat.phone)}
                    className={`w-full p-4 text-left transition-all flex items-start gap-3 cursor-pointer ${
                      isSelected ? 'bg-emerald-50/70 border-l-4 border-amarena-green' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-2xl bg-amarena-green/15 text-amarena-green font-black text-sm flex items-center justify-center flex-shrink-0">
                      {(chat.customerName || 'C').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="font-bold text-stone-800 text-sm truncate">{chat.customerName}</p>
                          {chat.hasAlert && (
                            <span className="px-1.5 py-0.5 rounded-md bg-red-500 text-white text-[9px] font-black uppercase tracking-wider flex-shrink-0 animate-pulse">
                              URGENTE
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-semibold text-stone-400 flex-shrink-0">
                          {formatTime(chat.lastAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-400 font-medium">{formatPhone(chat.phone)}</p>
                      <p className="text-xs text-stone-500 truncate mt-1">
                        {chat.lastRole === 'assistant' ? '🤖 ' : ''}
                        {chat.lastMessage}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Área de Mensagens (Direita) */}
        <div
          className={`md:col-span-8 flex flex-col min-h-0 bg-[#efeae2]/40 relative ${
            activeChat ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!activeChat ? (
            <div className="flex-1 flex flex-col items-center justify-center text-stone-400 p-8 text-center">
              <div className="w-16 h-16 rounded-3xl bg-white shadow-sm flex items-center justify-center text-amarena-green mb-4">
                <MessageCircle size={32} />
              </div>
              <p className="font-bold text-stone-600 text-base">Selecione uma conversa à esquerda</p>
              <p className="text-xs text-stone-400 mt-1 max-w-xs">
                Você pode acompanhar tudo que o atendente virtual conversou e assumir o atendimento quando quiser.
              </p>
            </div>
          ) : (
            <>
              {/* Header do Chat */}
              <div className="px-5 py-3.5 bg-white border-b border-stone-200/80 flex items-center justify-between gap-3 flex-shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedPhone(null)}
                    className="md:hidden p-2 rounded-xl bg-stone-100 text-stone-600 cursor-pointer"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <div className="w-10 h-10 rounded-2xl bg-amarena-green text-white font-black text-sm flex items-center justify-center flex-shrink-0">
                    {(activeChat.customerName || 'C').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-stone-800 text-sm sm:text-base truncate">
                      {activeChat.customerName}
                    </h3>
                    <p className="text-xs text-stone-400 flex items-center gap-1.5">
                      <Phone size={11} /> {formatPhone(activeChat.phone)} • {activeChat.messageCount} msgs
                    </p>
                  </div>
                </div>

                {/* Controle de Trava de Leitura */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !scrollLockedManual;
                    setScrollLockedManual(next);
                    showToast(
                      next
                        ? 'Leitura travada: a tela não vai rolar sozinha.'
                        : 'Rolagem inteligente ativada.'
                    );
                  }}
                  title="Travar a tela para ler mensagens longas com calma"
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition-all cursor-pointer flex-shrink-0 ${
                    scrollLockedManual
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {scrollLockedManual ? <Lock size={13} /> : <Unlock size={13} />}
                  <span className="hidden sm:inline">
                    {scrollLockedManual ? 'Leitura Travada' : 'Travar Leitura'}
                  </span>
                </button>
              </div>

              {/* Lista de Mensagens com Smart Scroll */}
              <div
                ref={messagesContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"
              >
                {activeChat.messages.map((msg) => {
                  const isAlert = msg.sender === 'alert';
                  if (isAlert) {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="max-w-[92%] rounded-2xl px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2 shadow-sm">
                          <AlertTriangle size={15} className="flex-shrink-0 text-red-600" />
                          <span>{msg.text}</span>
                        </div>
                      </div>
                    );
                  }
                  const isCustomer = msg.role === 'user';
                  const isHuman = msg.sender === 'human';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isCustomer ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 shadow-sm border text-sm leading-relaxed ${
                          isCustomer
                            ? 'bg-white border-stone-200/70 text-stone-800 rounded-tl-sm'
                            : isHuman
                            ? 'bg-amarena-red/10 border-amarena-red/20 text-stone-800 rounded-tr-sm'
                            : 'bg-emerald-50 border-emerald-200/70 text-stone-800 rounded-tr-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-1.5">
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
                              isCustomer
                                ? 'text-stone-400'
                                : isHuman
                                ? 'text-amarena-red'
                                : 'text-amarena-green'
                            }`}
                          >
                            {isCustomer ? (
                              <>
                                <User size={11} /> {activeChat.customerName}
                              </>
                            ) : isHuman ? (
                              <>
                                <User size={11} /> Loja (Manual)
                              </>
                            ) : (
                              <>
                                <Bot size={11} /> Atendente IA
                              </>
                            )}
                          </span>
                          <span className="text-[10px] text-stone-400 font-medium">
                            {formatTime(msg.createdAt)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Botão Flutuante de "Nova Mensagem" / "Ir para o final" */}
              {(hasUnreadBelow || isUserScrolledUp) && (
                <button
                  type="button"
                  onClick={() => scrollToBottom(true)}
                  className={`absolute bottom-20 right-6 z-20 px-4 py-2 rounded-full shadow-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                    hasUnreadBelow
                      ? 'bg-amarena-green text-white animate-bounce'
                      : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <ArrowDown size={14} />
                  {hasUnreadBelow ? 'Nova mensagem' : 'Ir para o final'}
                </button>
              )}

              {/* Campo de Resposta Manual */}
              <form
                onSubmit={handleSendManual}
                className="p-3.5 bg-white border-t border-stone-200/80 flex items-center gap-2.5 flex-shrink-0"
              >
                <input
                  type="text"
                  placeholder="Escreva uma mensagem manual para o cliente..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  disabled={sending}
                  className="flex-1 px-4 py-3 bg-stone-50 border border-stone-200 rounded-2xl text-sm outline-none focus:border-amarena-green"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="px-5 py-3 rounded-2xl bg-amarena-green text-white font-bold text-sm hover:brightness-105 transition-all flex items-center gap-2 shadow-sm disabled:opacity-40 cursor-pointer"
                >
                  <Send size={16} />
                  <span className="hidden sm:inline">{sending ? 'Enviando...' : 'Enviar'}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
