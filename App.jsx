import React, { useState, useMemo, useEffect } from 'react';

// --- CONFIGURATION ---
const API_URL = 'https://script.google.com/macros/s/AKfycbwV4_ljhahQA2nz_ffBxNNCzXDuVqnaAbN3mWJ7Hujqqxj6LLDdUa6Hp_2Qnp86FlJagg/exec';

// --- MOCK MENU DATA (ควรตรงกับหมวดหมู่แผนก: main, drink, appetizer, dessert) ---
const MENU_ITEMS = [
  { 
    id: 1, name: 'อเมริกาโน่ส้ม', price: 85, category: 'drink', 
    image: 'https://images.unsplash.com/photo-1558913346-6012c8b73f8a?w=400',
    modifierGroups: [
      {
        id: 'mg1', name: 'ระดับความหวาน', isRequired: true, isMultiple: false,
        options: [{ id: 'o1', name: 'หวานปกติ', price: 0, isAvailable: true }, { id: 'o2', name: 'หวานน้อย', price: 0, isAvailable: true }]
      }
    ]
  },
  {
    id: 2, name: 'ก๋วยเตี๋ยวน้ำใส', price: 55, category: 'main', 
    image: 'https://images.unsplash.com/photo-1569429593410-b498b3fb3387?w=400',
    modifierGroups: [
      {
        id: 'mg2', name: 'เลือกเส้น', isRequired: true, isMultiple: false,
        options: [{ id: 'o3', name: 'เส้นเล็ก', price: 0, isAvailable: true }, { id: 'o4', name: 'บะหมี่', price: 0, isAvailable: true }]
      }
    ]
  },
  { id: 3, name: 'เกี๊ยวซ่าทอด', price: 79, category: 'appetizer', image: 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?w=400', modifierGroups: [] },
  { id: 4, name: 'ครอฟเฟิล แพลน', price: 65, category: 'dessert', image: 'https://images.unsplash.com/photo-1627308595229-7830f5c90683?w=400', modifierGroups: [] },
];

const CATEGORIES = [
  { id: 'All', name: 'ทั้งหมด' },
  { id: 'main', name: 'อาหารหลัก' },
  { id: 'drink', name: 'เครื่องดื่ม' },
  { id: 'appetizer', name: 'ทานเล่น' },
  { id: 'dessert', name: 'ของหวาน' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('All');
  const [cart, setCart] = useState({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [tableNo, setTableNo] = useState('01');
  const [submittedOrders, setSubmittedOrders] = useState([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeItem, setActiveItem] = useState(null);
  const [selectedModifiers, setSelectedModifiers] = useState({});

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('table')) setTableNo(params.get('table'));
  }, []);

  const filteredMenu = useMemo(() => 
    activeTab === 'All' ? MENU_ITEMS : MENU_ITEMS.filter(i => i.category === activeTab)
  , [activeTab]);

  const updateCart = (item, mods, qtyChange) => {
    const modKey = Object.values(mods).flat().map(m => m.id).sort().join('-');
    const cartId = `${item.id}-${modKey}`;
    
    setCart(prev => {
      const existing = prev[cartId];
      const newQty = (existing?.quantity || 0) + qtyChange;
      if (newQty <= 0) {
        const { [cartId]: _, ...rest } = prev;
        return rest;
      }
      const extraPrice = Object.values(mods).flat().reduce((s, m) => s + m.price, 0);
      return {
        ...prev,
        [cartId]: { 
          ...item, 
          quantity: newQty, 
          selectedMods: mods, 
          totalUnitPrice: item.price + extraPrice,
          cartId 
        }
      };
    });
    if (qtyChange > 0) setActiveItem(null);
  };

  const totalPrice = Object.values(cart).reduce((s, i) => s + (i.totalUnitPrice * i.quantity), 0);

  const handlePlaceOrder = async () => {
    setIsSubmitting(true);
    const orderData = {
      action: 'placeOrder',
      data: {
        tableNo,
        totalPrice,
        items: Object.values(cart).map(i => ({
          name: i.name,
          category: i.category,
          qty: i.quantity,
          modifiers: Object.values(i.selectedMods).flat().map(m => m.name)
        }))
      }
    };

    try {
      const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(orderData) });
      const result = await res.json();
      if (result.success) {
        setSubmittedOrders(prev => [...Object.values(cart).map(i => ({...i, status: 'cooking', time: new Date().toLocaleTimeString()})), ...prev]);
        setCart({});
        setIsCartOpen(false);
        setIsHistoryOpen(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex justify-center font-sans">
      <div className="w-full max-w-md bg-stone-50 min-h-screen relative shadow-xl overflow-hidden pb-24">
        
        {/* Header */}
        <header className="bg-white p-6 pb-4 sticky top-0 z-20 shadow-sm rounded-b-[2rem]">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-stone-800 tracking-tight">Thonwithi</h1>
              <p className="text-stone-400 text-xs">Cafe & Eatery</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setIsHistoryOpen(true)} className="relative p-2 bg-stone-100 rounded-xl text-stone-600">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"></path><line x1="6" y1="17" x2="18" y2="17"></line></svg>
                {submittedOrders.length > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>}
              </button>
              <div className="bg-teal-50 px-4 py-2 rounded-xl text-center">
                <span className="block text-[10px] text-teal-600 font-bold uppercase">Table</span>
                <span className="text-lg font-bold text-teal-800 leading-none">{tableNo}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
            {CATEGORIES.map(c => (
              <button key={c.id} onClick={() => setActiveTab(c.id)} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${activeTab === c.id ? 'bg-teal-800 text-white shadow-md' : 'bg-stone-100 text-stone-500'}`}>
                {c.name}
              </button>
            ))}
          </div>
        </header>

        {/* Menu Grid */}
        <div className="p-4 grid grid-cols-2 gap-4">
          {filteredMenu.map(item => (
            <div key={item.id} className="bg-white p-3 rounded-[2rem] shadow-sm flex flex-col">
              <img src={item.image} className="w-full aspect-square object-cover rounded-[1.5rem] mb-3" />
              <h3 className="text-sm font-bold text-stone-800 mb-1">{item.name}</h3>
              <p className="text-teal-700 font-bold text-xs mb-3">฿{item.price}</p>
              <button 
                onClick={() => item.modifierGroups.length > 0 ? setActiveItem(item) : updateCart(item, {}, 1)}
                className="mt-auto w-full py-2 bg-stone-100 rounded-xl text-teal-800 text-xs font-bold active:scale-95 transition-all"
              >
                {item.modifierGroups.length > 0 ? 'เลือกตัวเลือก' : 'เพิ่ม'}
              </button>
            </div>
          ))}
        </div>

        {/* Floating Cart Button */}
        {totalPrice > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-md px-6 z-30">
            <button onClick={() => setIsCartOpen(true)} className="w-full bg-teal-800 text-white p-4 rounded-full flex justify-between items-center shadow-2xl active:scale-95 transition-all">
              <span className="font-bold bg-white/20 w-8 h-8 flex items-center justify-center rounded-full text-sm">
                {Object.values(cart).reduce((a,b) => a + b.quantity, 0)}
              </span>
              <span className="font-bold">ดูตะกร้าสินค้า</span>
              <span className="font-bold text-lg">฿{totalPrice}</span>
            </button>
          </div>
        )}

        {/* Modifier Modal */}
        {activeItem && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-end">
            <div className="w-full max-w-md bg-stone-50 rounded-t-[2.5rem] p-6 max-h-[80vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-stone-800">{activeItem.name}</h2>
                <button onClick={() => setActiveItem(null)} className="p-2 bg-stone-200 rounded-full text-stone-500">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>
              {activeItem.modifierGroups.map(group => (
                <div key={group.id} className="mb-6">
                  <h4 className="font-bold text-stone-700 mb-3">{group.name} {group.isRequired && <span className="text-red-500 text-xs font-normal">(บังคับเลือก)</span>}</h4>
                  <div className="space-y-2">
                    {group.options.map(opt => {
                      const selected = selectedModifiers[group.id]?.some(s => s.id === opt.id);
                      return (
                        <button 
                          key={opt.id}
                          onClick={() => {
                            setSelectedModifiers(prev => {
                              const current = prev[group.id] || [];
                              if (group.isMultiple) {
                                return selected ? { ...prev, [group.id]: current.filter(s => s.id !== opt.id) } : { ...prev, [group.id]: [...current, opt] };
                              }
                              return { ...prev, [group.id]: [opt] };
                            });
                          }}
                          className={`w-full p-4 rounded-2xl border-2 text-left flex justify-between transition-all ${selected ? 'border-teal-700 bg-teal-50' : 'border-white bg-white'}`}
                        >
                          <span className="font-bold text-stone-700 text-sm">{opt.name}</span>
                          {opt.price > 0 && <span className="text-stone-400 text-xs">+฿{opt.price}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <button 
                onClick={() => updateCart(activeItem, selectedModifiers, 1)}
                className="w-full py-4 bg-teal-800 text-white rounded-2xl font-bold shadow-lg mt-4"
              >
                ยืนยันการเลือก
              </button>
            </div>
          </div>
        )}

        {/* Cart Modal */}
        {isCartOpen && (
          <div className="fixed inset-0 bg-black/60 z-40 flex items-end">
            <div className="w-full max-w-md bg-stone-50 rounded-t-[3rem] p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-stone-800">ตะกร้าของคุณ</h2>
                <button onClick={() => setIsCartOpen(false)} className="p-2 bg-white rounded-full shadow-sm">
                   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>
              <div className="space-y-4 max-h-[50vh] overflow-y-auto mb-6 pr-2">
                {Object.values(cart).map(item => (
                  <div key={item.cartId} className="flex justify-between items-start bg-white p-4 rounded-2xl shadow-sm">
                    <div className="flex-1">
                      <h4 className="font-bold text-stone-800 text-sm">{item.name}</h4>
                      <p className="text-stone-400 text-[10px] mt-1">{Object.values(item.selectedMods).flat().map(m => m.name).join(', ')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => updateCart(item, item.selectedMods, -1)} className="w-8 h-8 bg-stone-100 rounded-lg flex items-center justify-center font-bold text-stone-600">-</button>
                      <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateCart(item, item.selectedMods, 1)} className="w-8 h-8 bg-stone-100 rounded-lg flex items-center justify-center font-bold text-stone-600">+</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center font-bold text-xl mb-6">
                <span className="text-stone-400">ทั้งหมด</span>
                <span className="text-teal-800">฿{totalPrice}</span>
              </div>
              <button 
                onClick={handlePlaceOrder}
                disabled={isSubmitting}
                className={`w-full py-4 rounded-2xl font-bold text-lg shadow-xl ${isSubmitting ? 'bg-stone-400 text-white' : 'bg-teal-800 text-white active:scale-95 transition-all'}`}
              >
                {isSubmitting ? 'กำลังส่งออเดอร์...' : 'สั่งอาหารเลย'}
              </button>
            </div>
          </div>
        )}

        {/* History Modal */}
        {isHistoryOpen && (
          <div className="fixed inset-0 bg-stone-100 z-50 flex flex-col p-6">
             <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-stone-800">ติดตามสถานะ</h2>
                <button onClick={() => setIsHistoryOpen(false)} className="p-3 bg-white rounded-2xl shadow-sm text-stone-500">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
             </div>
             <div className="flex-1 space-y-4 overflow-y-auto">
               {submittedOrders.length === 0 ? <p className="text-center text-stone-400 mt-20">ยังไม่มีรายการอาหารที่สั่ง</p> : 
                submittedOrders.map((order, i) => (
                  <div key={i} className="bg-white p-5 rounded-3xl shadow-sm border border-stone-100">
                    <div className="flex justify-between items-start mb-2">
                       <h4 className="font-bold text-stone-800 text-sm">{order.quantity}x {order.name}</h4>
                       <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${order.status === 'cooking' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>
                         {order.status === 'cooking' ? 'กำลังทำ' : 'เสิร์ฟแล้ว'}
                       </span>
                    </div>
                    <p className="text-stone-400 text-xs">เวลาสั่ง: {order.time}</p>
                  </div>
                ))
               }
             </div>
             <div className="mt-6 pt-6 border-t border-stone-200">
                <p className="text-center text-stone-500 font-medium text-sm">กรุณาชำระเงินที่เคาน์เตอร์แคชเชียร์</p>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}