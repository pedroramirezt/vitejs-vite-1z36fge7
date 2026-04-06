import { useState, useEffect } from "react";

const PRODUCTS = [
  { id: 1, name: "Empanada Crocante Valluna", price: 1500, emoji: "🫓", tag: "MASA DE MAÍZ", fav: false },
  { id: 2, name: "Aborrajado Tentación", price: 5000, emoji: "🍌", tag: null, fav: false },
  { id: 3, name: "Papas Aborrajadas Doraditas", price: 1500, emoji: "🥔", tag: null, fav: false },
  { id: 4, name: "Chorizo Artesanal Ahumado", price: 7000, emoji: "🌭", tag: "FAVORITO", fav: true },
  { id: 5, name: "Corazón Ahumado", price: 7000, emoji: "🍢", tag: "FAVORITO", fav: true },
  { id: 6, name: "Pastelito de Guiso Casero", price: 1500, emoji: "🥟", tag: null, fav: false },
];

const fmt = (n) => "$" + n.toLocaleString("es-CO");
const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

const STORAGE_KEY = "fogon_orders";

const loadOrders = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    return JSON.parse(saved).map(o => ({ ...o, time: new Date(o.time) }));
  } catch { return []; }
};

const saveOrders = (orders) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(orders)); } catch {}
};

const TABS = ["🛒 Pedido", "📋 Órdenes", "📊 Reportes"];

export default function App() {
  const [tab, setTab] = useState(0);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState(loadOrders);
  const [tableNum, setTableNum] = useState("1");
  const [animItem, setAnimItem] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  // Persistir órdenes en localStorage
  useEffect(() => { saveOrders(orders); }, [orders]);

  // Capturar evento de instalación PWA
  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setDeferredPrompt(e); setShowInstall(true); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowInstall(false);
  };

  const addToCart = (product) => {
    setAnimItem(product.id);
    setTimeout(() => setAnimItem(null), 350);
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const removeFromCart = (id) => setCart(prev => {
    const item = prev.find(i => i.id === id);
    if (item.qty === 1) return prev.filter(i => i.id !== id);
    return prev.map(i => i.id === id ? { ...i, qty: i.qty - 1 } : i);
  });

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const itemCount = cart.reduce((s, i) => s + i.qty, 0);

  const confirmOrder = () => {
    if (cart.length === 0) return;
    const order = { id: generateId(), table: tableNum, items: [...cart], total, time: new Date(), status: "abierta" };
    setOrders(prev => [order, ...prev]);
    setCart([]);
    setShowConfirm(false);
    setTab(1);
  };

  const closeOrder = (id) => setOrders(prev => prev.map(o => o.id === id ? { ...o, status: "cerrada" } : o));
  const deleteOrder = (id) => setOrders(prev => prev.filter(o => o.id !== id));

  const todaySales = orders.filter(o => {
    const today = new Date();
    const oDate = new Date(o.time);
    return o.status === "cerrada" &&
      oDate.getDate() === today.getDate() &&
      oDate.getMonth() === today.getMonth() &&
      oDate.getFullYear() === today.getFullYear();
  }).reduce((s, o) => s + o.total, 0);

  const openOrders = orders.filter(o => o.status === "abierta");
  const closedOrders = orders.filter(o => o.status === "cerrada");

  const salesByProduct = PRODUCTS.map(p => {
    const sold = closedOrders.flatMap(o => o.items).filter(i => i.id === p.id).reduce((s, i) => s + i.qty, 0);
    return { ...p, sold };
  }).filter(p => p.sold > 0).sort((a, b) => b.sold - a.sold);

  const S = styles;

  return (
    <div style={S.root}>

      {/* BANNER INSTALAR */}
      {showInstall && (
        <div style={S.installBanner}>
          <span style={{ fontSize: 13 }}>📲 Instala la app en tu celular</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => setShowInstall(false)} style={S.installDismiss}>Ahora no</button>
            <button onClick={handleInstall} style={S.installBtn}>Instalar</button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div style={S.header}>
        <div>
          <div style={S.headerSub}>🔥 Fritanga de Tradición</div>
          <div style={S.headerTitle}>El Fogón Valluno</div>
        </div>
        <div style={S.tableBox}>
          <div style={S.tableLabel}>MESA</div>
          <select value={tableNum} onChange={e => setTableNum(e.target.value)} style={S.tableSelect}>
            {[1,2,3,4,5,6,7,8,9,10].map(n => (
              <option key={n} value={n} style={{ background: "#2d1600", color: "#fff" }}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      {/* TABS */}
      <div style={S.tabs}>
        {TABS.map((t, i) => (
          <button key={i} onClick={() => setTab(i)} style={{ ...S.tab, ...(tab === i ? S.tabActive : {}) }}>
            {t}
            {i === 0 && itemCount > 0 && <span style={{ ...S.badge, background: "#C0392B", color: "#fff" }}>{itemCount}</span>}
            {i === 1 && openOrders.length > 0 && <span style={{ ...S.badge, background: "#e8a020", color: "#1a0e00" }}>{openOrders.length}</span>}
          </button>
        ))}
      </div>

      {/* SCROLL AREA */}
      <div style={S.scrollArea}>

        {/* ─── TAB 0: PEDIDO ─── */}
        {tab === 0 && (
          <div style={{ padding: "12px 12px 20px" }}>
            <div style={S.sectionLabel}>Menú</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {PRODUCTS.map(p => (
                <div key={p.id} onClick={() => addToCart(p)} style={{
                  ...S.productCard,
                  background: animItem === p.id ? "linear-gradient(135deg,#5a2000,#3d1500)" : "linear-gradient(135deg,#2d1600,#1f0e00)",
                  transform: animItem === p.id ? "scale(0.97)" : "scale(1)",
                  border: `1px solid ${p.fav ? "rgba(232,160,32,0.5)" : "rgba(255,255,255,0.06)"}`,
                  boxShadow: p.fav ? "0 0 14px rgba(232,160,32,0.1)" : "none",
                }}>
                  <div style={S.productEmoji}>{p.emoji}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={S.productName}>{p.name}</span>
                      {p.tag && (
                        <span style={{ ...S.tag, ...(p.fav ? S.tagFav : S.tagNormal) }}>
                          {p.fav ? "⭐ " : ""}{p.tag}
                        </span>
                      )}
                    </div>
                    <div style={S.productPrice}>{fmt(p.price)}</div>
                  </div>
                  <div style={S.addBtn}>+</div>
                </div>
              ))}
            </div>

            {/* Carrito */}
            {cart.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div style={S.sectionLabel}>Pedido actual — Mesa {tableNum}</div>
                <div style={S.cartBox}>
                  {cart.map((item, idx) => (
                    <div key={item.id} style={{
                      ...S.cartRow,
                      borderBottom: idx < cart.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none"
                    }}>
                      <span style={{ fontSize: 18 }}>{item.emoji}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, color: "#f5e6c8", fontStyle: "italic" }}>{item.name}</div>
                        <div style={{ fontSize: 11, color: "#a08060" }}>{fmt(item.price)} c/u</div>
                      </div>
                      <div style={S.qtyControls}>
                        <button onClick={() => removeFromCart(item.id)} style={S.qtyBtn}>−</button>
                        <span style={S.qtyNum}>{item.qty}</span>
                        <button onClick={() => addToCart(item)} style={{ ...S.qtyBtn, background: "#8B1A00", border: "none" }}>+</button>
                      </div>
                      <div style={S.cartItemTotal}>{fmt(item.price * item.qty)}</div>
                    </div>
                  ))}
                  <div style={S.cartTotal}>
                    <span style={{ fontSize: 13, color: "#e8c870", letterSpacing: 1 }}>TOTAL</span>
                    <span style={{ fontSize: 22, fontWeight: "bold", color: "#e8a020" }}>{fmt(total)}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button onClick={() => setCart([])} style={S.btnSecondary}>🗑 Vaciar</button>
                  <button onClick={() => setShowConfirm(true)} style={S.btnPrimary}>✅ Confirmar pedido</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 1: ÓRDENES ─── */}
        {tab === 1 && (
          <div style={{ padding: 12 }}>
            {orders.length === 0 ? (
              <div style={S.empty}>
                <div style={{ fontSize: 48, marginBottom: 10 }}>📋</div>
                <div style={{ fontSize: 14, fontStyle: "italic" }}>No hay órdenes todavía</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {orders.map(order => (
                  <div key={order.id} style={{
                    ...S.orderCard,
                    border: `1px solid ${order.status === "abierta" ? "rgba(232,160,32,0.4)" : "rgba(255,255,255,0.06)"}`,
                  }}>
                    <div style={{
                      ...S.orderHeader,
                      background: order.status === "abierta" ? "rgba(232,160,32,0.1)" : "rgba(0,0,0,0.2)",
                    }}>
                      <div>
                        <span style={{ fontSize: 15, fontWeight: "bold", color: "#f5e6c8" }}>Mesa {order.table}</span>
                        <span style={{
                          marginLeft: 8, fontSize: 9, padding: "2px 8px", borderRadius: 4, letterSpacing: 1,
                          background: order.status === "abierta" ? "rgba(232,160,32,0.3)" : "rgba(80,160,80,0.3)",
                          color: order.status === "abierta" ? "#e8c870" : "#80c880",
                          border: `1px solid ${order.status === "abierta" ? "rgba(232,160,32,0.4)" : "rgba(80,160,80,0.4)"}`,
                        }}>{order.status === "abierta" ? "🟡 Abierta" : "✅ Cerrada"}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 16, fontWeight: "bold", color: "#e8a020" }}>{fmt(order.total)}</div>
                        <div style={{ fontSize: 10, color: "#a08060" }}>
                          {new Date(order.time).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                    </div>
                    <div style={{ padding: "8px 14px" }}>
                      {order.items.map(item => (
                        <div key={item.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#c0a080", padding: "3px 0" }}>
                          <span>{item.emoji} {item.qty}× {item.name}</span>
                          <span style={{ color: "#f5e6c8" }}>{fmt(item.price * item.qty)}</span>
                        </div>
                      ))}
                    </div>
                    {order.status === "abierta" ? (
                      <div style={{ padding: "0 14px 12px", display: "flex", gap: 8 }}>
                        <button onClick={() => deleteOrder(order.id)} style={{ ...S.btnSecondary, flex: 1, padding: 10, fontSize: 13 }}>🗑 Eliminar</button>
                        <button onClick={() => closeOrder(order.id)} style={{
                          flex: 2, padding: 10, borderRadius: 8, border: "none",
                          background: "linear-gradient(135deg,#1a5c1a,#2d8c2d)",
                          color: "#fff", cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: "bold",
                        }}>💵 Marcar como cobrada</button>
                      </div>
                    ) : (
                      <div style={{ padding: "0 14px 10px" }}>
                        <button onClick={() => deleteOrder(order.id)} style={{ ...S.btnSecondary, width: "100%", padding: 8, fontSize: 12 }}>
                          🗑 Eliminar del historial
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 2: REPORTES ─── */}
        {tab === 2 && (
          <div style={{ padding: 12 }}>
            <div style={S.sectionLabel}>Resumen del día</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              {[
                { label: "Ventas del día", value: fmt(todaySales), icon: "💰" },
                { label: "Cerradas", value: closedOrders.length, icon: "✅" },
                { label: "Abiertas", value: openOrders.length, icon: "🟡" },
              ].map((s, i) => (
                <div key={i} style={S.statCard}>
                  <div style={{ fontSize: 22 }}>{s.icon}</div>
                  <div style={{ fontSize: i === 0 ? 13 : 22, fontWeight: "bold", color: "#e8a020", lineHeight: 1.2, marginTop: 4 }}>{s.value}</div>
                  <div style={{ fontSize: 9, color: "#a08060", marginTop: 4, letterSpacing: 0.5 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={S.sectionLabel}>Productos más vendidos</div>
            {salesByProduct.length === 0 ? (
              <div style={{ ...S.statCard, padding: "30px", textAlign: "center", fontSize: 13, fontStyle: "italic", color: "#a08060" }}>
                No hay ventas registradas aún
              </div>
            ) : (
              <div style={{ background: "linear-gradient(135deg,#2d1600,#1f0e00)", borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)", marginBottom: 16 }}>
                {salesByProduct.map((p, idx) => (
                  <div key={p.id} style={{ padding: "10px 14px", borderBottom: idx < salesByProduct.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontSize: 13, color: "#f5e6c8", fontStyle: "italic" }}>{p.emoji} {p.name}</span>
                      <span style={{ fontSize: 13, color: "#e8a020", fontWeight: "bold" }}>×{p.sold}</span>
                    </div>
                    <div style={{ height: 4, background: "rgba(255,255,255,0.05)", borderRadius: 2 }}>
                      <div style={{
                        height: "100%", borderRadius: 2,
                        background: "linear-gradient(90deg,#8B1A00,#e8a020)",
                        width: `${(p.sold / salesByProduct[0].sold) * 100}%`,
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {closedOrders.length > 0 && (
              <>
                <div style={S.sectionLabel}>Historial de ventas</div>
                <div style={{ background: "linear-gradient(135deg,#2d1600,#1f0e00)", borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)" }}>
                  {closedOrders.map((o, idx) => (
                    <div key={o.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderBottom: idx < closedOrders.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                      <div>
                        <div style={{ fontSize: 13, color: "#f5e6c8" }}>Mesa {o.table}</div>
                        <div style={{ fontSize: 11, color: "#a08060" }}>
                          {new Date(o.time).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })} · {o.items.length} producto(s)
                        </div>
                      </div>
                      <div style={{ fontSize: 15, fontWeight: "bold", color: "#e8a020" }}>{fmt(o.total)}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* MODAL CONFIRMAR */}
      {showConfirm && (
        <div style={S.modalOverlay} onClick={() => setShowConfirm(false)}>
          <div style={S.modalSheet} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🔥</div>
              <div style={{ fontSize: 18, fontWeight: "bold", fontStyle: "italic", color: "#f5e6c8" }}>Confirmar pedido</div>
              <div style={{ fontSize: 13, color: "#a08060", marginTop: 4 }}>Mesa {tableNum} · {itemCount} ítem(s)</div>
            </div>
            <div style={S.modalItems}>
              {cart.map(item => (
                <div key={item.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#c0a080", padding: "3px 0" }}>
                  <span>{item.emoji} {item.qty}× {item.name}</span>
                  <span style={{ color: "#f5e6c8" }}>{fmt(item.price * item.qty)}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(232,160,32,0.2)" }}>
                <span style={{ color: "#e8c870", fontWeight: "bold", letterSpacing: 1, fontSize: 13 }}>TOTAL</span>
                <span style={{ color: "#e8a020", fontWeight: "bold", fontSize: 20 }}>{fmt(total)}</span>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowConfirm(false)} style={{ ...S.btnSecondary, flex: 1, padding: 14 }}>Cancelar</button>
              <button onClick={confirmOrder} style={{ ...S.btnPrimary, flex: 2, padding: 14, fontSize: 15 }}>✅ Confirmar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Estilos centralizados ──────────────────────────────────────────────────
const styles = {
  root: {
    height: "100dvh", display: "flex", flexDirection: "column",
    background: "linear-gradient(160deg,#1a0e00 0%,#2d1600 40%,#1a0a00 100%)",
    fontFamily: "'Georgia','Times New Roman',serif", color: "#f5e6c8",
    maxWidth: 480, margin: "0 auto", overflow: "hidden",
  },
  installBanner: {
    background: "#8B1A00", padding: "8px 16px",
    display: "flex", justifyContent: "space-between", alignItems: "center",
    fontSize: 12, color: "#fff", gap: 10, flexShrink: 0,
  },
  installBtn: {
    background: "#e8a020", color: "#1a0e00", border: "none", borderRadius: 6,
    padding: "4px 10px", fontSize: 12, fontWeight: "bold", cursor: "pointer", fontFamily: "inherit",
  },
  installDismiss: {
    background: "transparent", color: "rgba(255,255,255,0.6)", border: "none",
    fontSize: 12, cursor: "pointer", fontFamily: "inherit",
  },
  header: {
    background: "linear-gradient(135deg,#8B1A00 0%,#C0392B 50%,#8B1A00 100%)",
    padding: "14px 20px 12px", boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
    borderBottom: "2px solid #e8a020", flexShrink: 0,
    display: "flex", alignItems: "center", justifyContent: "space-between",
  },
  headerSub: { fontSize: 10, letterSpacing: 3, color: "#e8c870", textTransform: "uppercase", marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#fff", fontStyle: "italic", lineHeight: 1 },
  tableBox: {
    background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: "6px 14px",
    border: "1px solid rgba(232,160,32,0.4)", textAlign: "center",
  },
  tableLabel: { fontSize: 10, color: "#e8c870", letterSpacing: 1 },
  tableSelect: {
    background: "transparent", border: "none", color: "#fff",
    fontSize: 20, fontWeight: "bold", textAlign: "center", cursor: "pointer", fontFamily: "inherit",
  },
  tabs: {
    display: "flex", background: "rgba(0,0,0,0.4)",
    borderBottom: "1px solid rgba(232,160,32,0.2)", flexShrink: 0,
  },
  tab: {
    flex: 1, padding: "10px 4px", border: "none", cursor: "pointer",
    background: "transparent", color: "#a08060", fontSize: 12, fontFamily: "inherit",
    borderBottom: "2px solid transparent", transition: "all 0.2s", position: "relative",
  },
  tabActive: {
    background: "rgba(139,26,0,0.6)", color: "#e8c870",
    borderBottom: "2px solid #e8a020",
  },
  badge: {
    position: "absolute", top: 4, right: "50%", transform: "translateX(14px)",
    borderRadius: "50%", width: 16, height: 16, fontSize: 9,
    display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold",
  },
  scrollArea: { flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch" },
  sectionLabel: { fontSize: 10, color: "#a08060", letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 },
  productCard: {
    borderRadius: 12, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12,
    cursor: "pointer", transition: "all 0.15s",
  },
  productEmoji: {
    fontSize: 30, width: 46, height: 46, display: "flex", alignItems: "center", justifyContent: "center",
    background: "rgba(0,0,0,0.3)", borderRadius: 10, flexShrink: 0,
  },
  productName: { fontSize: 14, fontWeight: "bold", color: "#f5e6c8", fontStyle: "italic" },
  productPrice: { fontSize: 16, color: "#e8a020", fontWeight: "bold", marginTop: 2 },
  tag: { fontSize: 8, letterSpacing: 1, padding: "2px 6px", borderRadius: 4, whiteSpace: "nowrap" },
  tagFav: { background: "rgba(232,160,32,0.2)", color: "#e8c870", border: "1px solid rgba(232,160,32,0.4)" },
  tagNormal: { background: "rgba(255,255,255,0.1)", color: "#c0a080", border: "1px solid rgba(255,255,255,0.15)" },
  addBtn: {
    width: 32, height: 32, background: "#8B1A00", borderRadius: "50%",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 20, color: "#fff", flexShrink: 0, boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
  },
  cartBox: {
    background: "rgba(0,0,0,0.35)", borderRadius: 14,
    border: "1px solid rgba(232,160,32,0.2)", overflow: "hidden",
  },
  cartRow: { display: "flex", alignItems: "center", padding: "10px 14px", gap: 10 },
  qtyControls: { display: "flex", alignItems: "center", gap: 8 },
  qtyBtn: {
    width: 26, height: 26, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.2)",
    background: "rgba(255,255,255,0.05)", color: "#f5e6c8", cursor: "pointer",
    fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center",
  },
  qtyNum: { fontSize: 15, fontWeight: "bold", minWidth: 20, textAlign: "center" },
  cartItemTotal: { fontSize: 14, fontWeight: "bold", color: "#e8a020", minWidth: 52, textAlign: "right" },
  cartTotal: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "12px 14px", background: "rgba(139,26,0,0.2)",
    borderTop: "1px solid rgba(232,160,32,0.3)",
  },
  btnPrimary: {
    flex: 2, padding: "12px", borderRadius: 10, border: "none",
    background: "linear-gradient(135deg,#8B1A00,#C0392B)",
    color: "#fff", cursor: "pointer", fontSize: 14, fontWeight: "bold",
    fontFamily: "inherit", boxShadow: "0 4px 14px rgba(139,26,0,0.5)",
  },
  btnSecondary: {
    flex: 1, padding: "12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.15)",
    background: "transparent", color: "#a08060", cursor: "pointer", fontSize: 13, fontFamily: "inherit",
  },
  statCard: {
    flex: 1, background: "linear-gradient(135deg,#2d1600,#1f0e00)",
    borderRadius: 12, padding: "12px 10px", textAlign: "center",
    border: "1px solid rgba(255,255,255,0.06)",
  },
  orderCard: {
    background: "linear-gradient(135deg,#2d1600,#1f0e00)",
    borderRadius: 12, overflow: "hidden",
  },
  orderHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "10px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)",
  },
  empty: { textAlign: "center", padding: "60px 20px", color: "#a08060" },
  modalOverlay: {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)",
    display: "flex", alignItems: "flex-end", zIndex: 200,
  },
  modalSheet: {
    background: "linear-gradient(160deg,#2d1600,#1a0e00)",
    borderRadius: "20px 20px 0 0", padding: "24px 20px 32px",
    width: "100%", border: "1px solid rgba(232,160,32,0.3)", borderBottom: "none",
  },
  modalItems: {
    background: "rgba(0,0,0,0.3)", borderRadius: 10, padding: "12px 14px",
    marginBottom: 16, border: "1px solid rgba(232,160,32,0.15)",
  },
};
