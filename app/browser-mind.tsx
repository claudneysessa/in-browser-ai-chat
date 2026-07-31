"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { MLCEngine } from "@mlc-ai/web-llm";

const MODEL_ID = "Qwen2.5-0.5B-Instruct-q4f16_1-MLC";
const DB_NAME = "browsermind";
const STORE_NAME = "conversations";
const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

type Role = "user" | "assistant";
type Source = {
  title: string;
  url: string;
  excerpt: string;
};
type Message = {
  id: string;
  role: Role;
  content: string;
  sources?: Source[];
  researchedAt?: number;
};
type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

type ModelState =
  | "checking"
  | "not-supported"
  | "not-downloaded"
  | "downloading"
  | "ready"
  | "error";

function uid() {
  return crypto.randomUUID();
}

function createConversation(): Conversation {
  return {
    id: uid(),
    title: "Nova conversa",
    messages: [],
    updatedAt: Date.now(),
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function loadConversations() {
  const db = await openDatabase();
  const conversations = await new Promise<Conversation[]>((resolve, reject) => {
    const request = db
      .transaction(STORE_NAME, "readonly")
      .objectStore(STORE_NAME)
      .getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.close();
  const cutoff = Date.now() - RETENTION_MS;
  return conversations
    .filter((item) => item.updatedAt >= cutoff)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

async function saveConversation(conversation: Conversation) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = db
      .transaction(STORE_NAME, "readwrite")
      .objectStore(STORE_NAME)
      .put(conversation);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  db.close();
}

async function removeConversation(id: string) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = db
      .transaction(STORE_NAME, "readwrite")
      .objectStore(STORE_NAME)
      .delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  db.close();
}

async function clearConversationStore() {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = db
      .transaction(STORE_NAME, "readwrite")
      .objectStore(STORE_NAME)
      .clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  db.close();
}

async function researchWikipedia(query: string): Promise<Source[]> {
  const stopwords = new Set([
    "como",
    "para",
    "porque",
    "por",
    "que",
    "qual",
    "quais",
    "quem",
    "uma",
    "uns",
    "das",
    "dos",
    "isso",
    "isto",
    "sobre",
  ]);
  const researchQuery =
    query
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\p{L}\p{N}._-]+/gu, " ")
      .split(" ")
      .filter((term) => term.length > 2 && !stopwords.has(term.toLowerCase()))
      .join(" ") || query;

  async function fetchLanguage(language: "pt" | "en") {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      origin: "*",
      generator: "search",
      gsrsearch: researchQuery,
      gsrlimit: "4",
      prop: "extracts|info",
      exintro: "1",
      explaintext: "1",
      exsentences: "6",
      inprop: "url",
    });
    const response = await fetch(
      `https://${language}.wikipedia.org/w/api.php?${params.toString()}`,
    );
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      query?: {
        pages?: Record<
          string,
          { title: string; fullurl: string; extract?: string; index?: number }
        >;
      };
    };
    return Object.values(payload.query?.pages ?? {})
      .filter((page) => page.extract)
      .map((page) => ({
        title: page.title,
        url: page.fullurl,
        excerpt: page.extract ?? "",
        index: page.index ?? 99,
      }));
  }

  const [portuguese, english] = await Promise.all([
    fetchLanguage("pt"),
    fetchLanguage("en"),
  ]);
  const normalizedQuery = researchQuery.toLowerCase();
  return [...portuguese, ...english]
    .sort((a, b) => {
      const aExact = a.title.toLowerCase() === normalizedQuery ? 0 : 1;
      const bExact = b.title.toLowerCase() === normalizedQuery ? 0 : 1;
      return aExact - bExact || a.index - b.index;
    })
    .filter(
      (source, index, collection) =>
        collection.findIndex((candidate) => candidate.url === source.url) ===
        index,
    )
    .slice(0, 3)
    .map(({ title, url, excerpt }) => ({ title, url, excerpt }));
}

export function BrowserMind() {
  const initialConversation = useMemo(createConversation, []);
  const [conversations, setConversations] = useState<Conversation[]>([
    initialConversation,
  ]);
  const [activeId, setActiveId] = useState(initialConversation.id);
  const [input, setInput] = useState("");
  const [modelState, setModelState] = useState<ModelState>("checking");
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("Verificando o navegador…");
  const [generating, setGenerating] = useState(false);
  const [researchMode, setResearchMode] = useState(false);
  const [researching, setResearching] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const engineRef = useRef<MLCEngine | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const active =
    conversations.find((conversation) => conversation.id === activeId) ??
    conversations[0];

  useEffect(() => {
    loadConversations()
      .then((saved) => {
        if (saved.length) {
          setConversations(saved);
          setActiveId(saved[0].id);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [active?.messages, generating]);

  useEffect(() => {
    async function checkModel() {
      if (!("gpu" in navigator)) {
        setModelState("not-supported");
        setProgressText("WebGPU não está disponível neste navegador.");
        return;
      }
      try {
        const { hasModelInCache } = await import("@mlc-ai/web-llm");
        const cached = await hasModelInCache(MODEL_ID);
        setModelState(cached ? "not-downloaded" : "not-downloaded");
        setProgressText(
          cached
            ? "Modelo encontrado no navegador. Clique para carregar."
            : "O modelo ainda não foi baixado neste navegador.",
        );
      } catch {
        setModelState("error");
        setProgressText("Não foi possível verificar o modelo.");
      }
    }
    checkModel();
  }, []);

  async function loadModel() {
    setModelState("downloading");
    setProgress(0);
    try {
      const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
      engineRef.current = await CreateMLCEngine(MODEL_ID, {
        initProgressCallback: ({ progress: value }) => {
          const percentage = Math.round(value * 100);
          setProgress(percentage);
          setProgressText(
            percentage < 35
              ? "Buscando o modelo…"
              : percentage < 85
                ? "Preparando a IA no seu navegador…"
                : "Quase lá. Arrumando os últimos neurônios…",
          );
        },
      });
      setModelState("ready");
      setProgress(100);
      setProgressText("Tudo pronto. Agora pergunte alguma coisa.");
    } catch (error) {
      setModelState("error");
      setProgressText(
        error instanceof Error ? error.message : "Falha ao carregar o modelo.",
      );
    }
  }

  async function deleteModel() {
    if (
      !window.confirm(
        "Remover o modelo deste navegador? Será necessário baixá-lo novamente para conversar.",
      )
    ) {
      return;
    }
    await engineRef.current?.unload();
    engineRef.current = null;
    const { deleteModelAllInfoInCache } = await import("@mlc-ai/web-llm");
    await deleteModelAllInfoInCache(MODEL_ID);
    setModelState("not-downloaded");
    setProgress(0);
    setProgressText("Modelo removido deste navegador.");
  }

  function updateActive(updater: (conversation: Conversation) => Conversation) {
    setConversations((current) => {
      const next = current.map((conversation) =>
        conversation.id === activeId ? updater(conversation) : conversation,
      );
      const changed = next.find((conversation) => conversation.id === activeId);
      if (changed) void saveConversation(changed);
      return next.sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const content = input.trim();
    if (!content || generating || modelState !== "ready" || !engineRef.current) {
      return;
    }

    const userMessage: Message = { id: uid(), role: "user", content };
    const assistantId = uid();
    let sources: Source[] = [];
    if (researchMode) {
      setResearching(true);
      try {
        sources = await researchWikipedia(content);
      } catch (error) {
        setResearching(false);
        window.alert(
          error instanceof Error
            ? error.message
            : "Não foi possível realizar a pesquisa.",
        );
        return;
      }
      setResearching(false);
    }
    const assistantMessage: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      sources,
      researchedAt: sources.length ? Date.now() : undefined,
    };
    const sourceMessages = [...active.messages, userMessage];
    setInput("");
    setGenerating(true);

    updateActive((conversation) => ({
      ...conversation,
      title:
        conversation.messages.length === 0
          ? content.slice(0, 42)
          : conversation.title,
      messages: [...conversation.messages, userMessage, assistantMessage],
      updatedAt: Date.now(),
    }));

    try {
      const stream = await engineRef.current.chat.completions.create({
        messages: [
          {
            role: "system",
            content:
              sources.length > 0
                ? `Você é um assistente didático. Responda em português do Brasil usando somente as fontes fornecidas quando fizer afirmações factuais. Se as fontes forem insuficientes, diga isso claramente. Cite as fontes no texto como [1], [2] ou [3].\n\nFONTES PESQUISADAS:\n${sources
                    .map(
                      (source, index) =>
                        `[${index + 1}] ${source.title}\n${source.excerpt}`,
                    )
                    .join("\n\n")}`
                : "Você é um assistente didático. Responda de forma clara, breve e honesta em português do Brasil.",
          },
          ...sourceMessages.map(({ role, content: messageContent }) => ({
            role,
            content: messageContent,
          })),
        ],
        stream: true,
        temperature: 0.7,
        max_tokens: 320,
      });

      let answer = "";
      for await (const chunk of stream) {
        answer += chunk.choices[0]?.delta.content ?? "";
        const currentAnswer = answer;
        updateActive((conversation) => ({
          ...conversation,
          messages: conversation.messages.map((message) =>
            message.id === assistantId
              ? { ...message, content: currentAnswer }
              : message,
          ),
          updatedAt: Date.now(),
        }));
      }
    } catch (error) {
      updateActive((conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                content:
                  error instanceof Error
                    ? `Não consegui responder: ${error.message}`
                    : "Não consegui responder desta vez.",
              }
            : message,
        ),
        updatedAt: Date.now(),
      }));
    } finally {
      setGenerating(false);
    }
  }

  function newConversation() {
    const conversation = createConversation();
    setActiveId(conversation.id);
    setConversations((current) => [
      conversation,
      ...current.filter((item) => item.messages.length > 0),
    ]);
    void saveConversation(conversation);
    setSidebarOpen(false);
  }

  async function deleteConversation(id: string) {
    await removeConversation(id);
    setConversations((current) => {
      const remaining = current.filter((conversation) => conversation.id !== id);
      if (remaining.length) {
        if (activeId === id) setActiveId(remaining[0].id);
        return remaining;
      }
      const replacement = createConversation();
      setActiveId(replacement.id);
      return [replacement];
    });
  }

  async function clearHistory() {
    if (!window.confirm("Apagar todas as conversas salvas neste navegador?")) {
      return;
    }
    await clearConversationStore();
    const replacement = createConversation();
    setConversations([replacement]);
    setActiveId(replacement.id);
  }

  async function stopGeneration() {
    await engineRef.current?.interruptGenerate();
    setGenerating(false);
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div>
            <strong>IAí?</strong>
            <span>IA local no navegador</span>
          </div>
        </div>

        <button type="button" className="new-chat" onClick={newConversation}>
          <span>＋</span> Nova conversa
        </button>

        <div className="history-heading">
          <span>Histórico local</span>
          <button onClick={clearHistory} title="Limpar histórico">
            Limpar
          </button>
        </div>
        <nav className="history-list" aria-label="Conversas">
          {conversations.map((conversation) => (
            <div
              className={`history-item ${
                conversation.id === activeId ? "active" : ""
              }`}
              key={conversation.id}
            >
              <button
                className="history-select"
                onClick={() => {
                  setActiveId(conversation.id);
                  setSidebarOpen(false);
                }}
              >
                <span>◌</span>
                <span>{conversation.title}</span>
              </button>
              <button
                className="history-delete"
                onClick={() => deleteConversation(conversation.id)}
                aria-label={`Excluir ${conversation.title}`}
              >
                ×
              </button>
            </div>
          ))}
        </nav>

        <div className="privacy-note">
          <span className="privacy-dot" />
          <div>
            <strong>Privado por padrão</strong>
            <p>Conversas e modelo ficam somente neste dispositivo.</p>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Fechar menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <section className="workspace">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir histórico"
          >
            ☰
          </button>
          <div className="model-title">
            <span className={`status-dot status-${modelState}`} />
            <div>
              <strong>Qwen2.5 0.5B</strong>
              <span>
                {modelState === "ready"
                  ? "Pronto · WebGPU"
                  : modelState === "downloading"
                    ? `${progress}% · ${progressText}`
                    : "Modelo local quantizado"}
              </span>
            </div>
          </div>
          <button
            className={`research-toggle ${researchMode ? "enabled" : ""}`}
            onClick={() => setResearchMode((current) => !current)}
            aria-pressed={researchMode}
            title="Consultar fontes online antes de responder"
          >
            <span>⌕</span>
            {researchMode ? "Pesquisa ligada" : "Pesquisa desligada"}
          </button>
          {modelState === "ready" ? (
            <button className="model-action danger" onClick={deleteModel}>
              Remover modelo
            </button>
          ) : (
            <button
              className="model-action"
              onClick={loadModel}
              disabled={
                modelState === "checking" ||
                modelState === "downloading" ||
                modelState === "not-supported"
              }
            >
              {modelState === "downloading"
                ? `Carregando ${progress}%`
                : "Carregar modelo"}
            </button>
          )}
        </header>

        <div className="chat-scroll">
          {active.messages.length === 0 ? (
            <section className="welcome">
              <span className="eyebrow">PROCESSAMENTO 100% LOCAL</span>
              <h1>Uma IA direto do navegador?</h1>
              <p>
                É possível, sim — e está aqui. Sem servidor, sem chave de API e
                com o modelo rodando no seu dispositivo. Duvida? Eu te provo.
              </p>
              <span className="playful-invite">Segue aí…</span>

              <div className="model-card">
                <div className="model-card-top">
                  <div>
                    <span className="card-label">MODELO SELECIONADO</span>
                    <strong>Qwen2.5-0.5B-Instruct</strong>
                  </div>
                  <span className="size-pill">≈ 945 MB em uso</span>
                </div>
                <p>{progressText}</p>
                {(modelState === "downloading" || progress > 0) && (
                  <div className="progress-track">
                    <span style={{ width: `${progress}%` }} />
                  </div>
                )}
                {modelState !== "ready" && modelState !== "not-supported" && (
                  <button
                    className="download-button"
                    onClick={loadModel}
                    disabled={modelState === "downloading"}
                  >
                    {modelState === "downloading"
                      ? `Preparando… ${progress}%`
                      : "Quero ver funcionando"}
                  </button>
                )}
                {modelState === "not-supported" && (
                  <div className="compatibility-warning">
                    Este navegador não oferece WebGPU. Use uma versão recente
                    do Chrome ou Edge em um dispositivo compatível.
                  </div>
                )}
                {modelState === "ready" && (
                  <div className="ready-message">
                    ✓ Pronto. Eu disse que era possível.
                  </div>
                )}
              </div>

              <div className="feature-row">
                <span>Sem conta</span>
                <span>Sem API</span>
                <span>Histórico por 7 dias</span>
              </div>
            </section>
          ) : (
            <div className="messages">
              {active.messages.map((message) => (
                <article className={`message ${message.role}`} key={message.id}>
                  <div className="message-avatar">
                    {message.role === "user" ? "Você" : "IA"}
                  </div>
                  <div>
                    <strong>
                      {message.role === "user" ? "Você" : "IAí?"}
                    </strong>
                    <p>
                      {message.content ||
                        (generating ? "Pensando…" : "Resposta interrompida.")}
                    </p>
                    {message.sources && message.sources.length > 0 && (
                      <div className="message-sources">
                        <span className="sources-label">
                          Fontes consultadas ·{" "}
                          {message.researchedAt
                            ? new Date(message.researchedAt).toLocaleDateString(
                                "pt-BR",
                              )
                            : ""}
                        </span>
                        <div className="source-grid">
                          {message.sources.map((source, index) => (
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noreferrer"
                              key={source.url}
                            >
                              <span>{index + 1}</span>
                              <strong>{source.title}</strong>
                              <small>Wikipédia</small>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <footer className="composer-wrap">
          <form className="composer" onSubmit={sendMessage}>
            <div
              className={`composer-mode ${researchMode ? "active" : ""}`}
              title={
                researchMode
                  ? "A pergunta será pesquisada na Wikipédia"
                  : "Resposta apenas com o conhecimento do modelo"
              }
            >
              {researchMode ? "⌕" : "IA"}
            </div>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={
                modelState === "ready"
                  ? "Envie uma mensagem…"
                  : "Carregue o modelo para começar…"
              }
              rows={1}
              disabled={modelState !== "ready" || generating || researching}
              aria-label="Mensagem"
            />
            {generating ? (
              <button
                type="button"
                className="send-button stop"
                onClick={stopGeneration}
                aria-label="Interromper resposta"
              >
                ■
              </button>
            ) : (
              <button
                type="submit"
                className="send-button"
                disabled={!input.trim() || modelState !== "ready"}
                aria-label="Enviar mensagem"
              >
                ↑
              </button>
            )}
          </form>
          <p>
            {researching
              ? "Consultando fontes online…"
              : researchMode
                ? "Pesquisa online pela Wikipédia · inferência local · fontes visíveis"
                : "Modelo pequeno para fins educacionais. As respostas podem conter erros."}
          </p>
          <div className="course-credit" aria-label="Créditos do projeto">
            <span>
              Powered by <strong>Claudney Sarti Sessa</strong>
            </span>
            <span>
              Web AI com Erick Wendel · Engenharia de Software com IA Aplicada
              · UNIPDS
            </span>
          </div>
        </footer>
      </section>
    </main>
  );
}
