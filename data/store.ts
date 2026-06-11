import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_ITEMS, ItemType } from './items';
import { StoreInfo, DEFAULT_STORE_INFO } from './bill-templates';

// ============ TYPES ============

export interface RoomItem extends ItemType {
  remaining: number;
}

export interface HourlyService {
  id: string;
  name: string;        // "Dịch vụ 1"
  staffName: string;   // "nhím"
  price: number;       // đơn giá/giờ
  priceTier: string;   // "VIP 1"
  time1: string | null; // ISO check-in
  time2: string | null; // ISO check-out (null = đang chạy)
}

export interface ServicePriceTier {
  id: string;
  name: string;  // "VIP 1"
  price: number; // 200000
}

export const DEFAULT_PRICE_TIERS: ServicePriceTier[] = [
  { id: 'vip1', name: 'VIP 1', price: 200000 },
  { id: 'vip2', name: 'VIP 2', price: 250000 },
  { id: 'vip3', name: 'VIP 3', price: 300000 },
];

export interface QrCode {
  id: string;
  name: string;      // "chị Hải", "Anh Nam"
  imageUri: string;   // URI ảnh từ gallery
}

export interface Room {
  id: string;
  name: string;
  status: 'available' | 'occupied';
  items: RoomItem[];
  services: HourlyService[];
  startTime?: string;
}

export interface BillServiceItem {
  name: string;
  staffName: string;
  price: number;
  time1: string;
  time2: string;
  hours: number;
  total: number;
}

export type PaymentMethod = 'unpaid' | 'cash' | 'transfer' | 'mixed';

export interface PaymentInfo {
  method: PaymentMethod;
  cashAmount: number;
  transferAmount: number;
  accountName?: string;
  note?: string;
}

export interface BillData {
  roomName: string;
  startTime: string;
  endTime: string;
  items: {
    id?: string;
    name: string;
    emoji: string;
    imageUri?: string;
    unit: string;
    initial: number;
    remaining: number;
    consumed: number;
    price: number;
    total: number;
  }[];
  services?: BillServiceItem[];
  grandTotal: number;
  discount?: number;  // chiết khấu / giảm giá
  payment?: PaymentInfo;
}

// Bill history entry — saved when room is closed
export interface BillHistoryEntry extends BillData {
  id: string;           // unique ID
  closedAt: string;     // ISO timestamp when bill was finalized
}

// ============ DEFAULT ROOMS ============

const DEFAULT_ROOMS: Room[] = [
  { id: '1', name: 'Phòng 1', status: 'available', items: [], services: [] },
  { id: '2', name: 'Phòng 2', status: 'available', items: [], services: [] },
];

// ============ CONTEXT ============

interface StoreContextType {
  rooms: Room[];
  billHistory: BillHistoryEntry[];
  pendingBill: BillData | null;
  selectedTemplateId: string;
  storeInfo: StoreInfo;
  customItems: ItemType[];
  priceTiers: ServicePriceTier[];
  staffNameHistory: string[];
  openRoom: (roomId: string) => void;
  closeRoom: (roomId: string, discount?: number, payment?: PaymentInfo) => void;
  updateRemaining: (roomId: string, itemId: string, remaining: number) => void;
  generateBill: (roomId: string) => BillData | null;
  setPendingBill: (bill: BillData | null) => void;
  resetRoom: (roomId: string) => void;
  clearHistory: () => void;
  setSelectedTemplate: (id: string) => void;
  setStoreInfo: (info: StoreInfo) => void;
  addItem: (item: ItemType) => void;
  removeItem: (itemId: string) => void;
  updateItem: (itemId: string, updates: Partial<ItemType>) => void;
  updateItemPrice: (itemId: string, newPrice: number) => void;
  addRoom: (name: string) => void;
  removeRoom: (roomId: string) => void;
  updateRoomName: (roomId: string, name: string) => void;
  updateRoomStartTime: (roomId: string, startTime: string) => void;
  addItemQty: (roomId: string, itemId: string, addQty: number) => void;
  addCustomRoomItem: (roomId: string, name: string, qty: number, price: number) => void;
  // Services
  addService: (roomId: string, svc: HourlyService) => void;
  updateService: (roomId: string, svcId: string, updates: Partial<HourlyService>) => void;
  removeService: (roomId: string, svcId: string) => void;
  setPriceTiers: (tiers: ServicePriceTier[]) => void;
  addStaffName: (name: string) => void;
  // QR codes
  qrCodes: QrCode[];
  selectedQrId: string | null;
  addQrCode: (name: string, imageUri: string) => void;
  removeQrCode: (id: string) => void;
  setSelectedQr: (id: string | null) => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [rooms, setRooms] = useState<Room[]>(DEFAULT_ROOMS);
  const [billHistory, setBillHistory] = useState<BillHistoryEntry[]>([]);
  const [pendingBill, setPendingBill] = useState<BillData | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('kiotviet');
  const [storeInfo, setStoreInfo] = useState<StoreInfo>(DEFAULT_STORE_INFO);
  const [customItems, setCustomItems] = useState<ItemType[]>(DEFAULT_ITEMS);
  const [priceTiers, setPriceTiersState] = useState<ServicePriceTier[]>(DEFAULT_PRICE_TIERS);
  const [staffNameHistory, setStaffNameHistory] = useState<string[]>([]);
  const [qrCodes, setQrCodes] = useState<QrCode[]>([]);
  const [selectedQrId, setSelectedQrId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load ALL persisted data on startup
  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem('rooms'),
      AsyncStorage.getItem('billHistory'),
      AsyncStorage.getItem('selectedTemplateId'),
      AsyncStorage.getItem('storeInfo'),
      AsyncStorage.getItem('customItems'),
      AsyncStorage.getItem('priceTiers'),
      AsyncStorage.getItem('staffNames'),
      AsyncStorage.getItem('qrCodes'),
      AsyncStorage.getItem('selectedQrId'),
    ]).then(([vRooms, vBills, vTmpl, vStore, vItems, vTiers, vStaff, vQr, vQrId]) => {
      if (vRooms) setRooms(JSON.parse(vRooms));
      if (vBills) setBillHistory(JSON.parse(vBills));
      if (vTmpl) setSelectedTemplateId(JSON.parse(vTmpl));
      if (vStore) setStoreInfo(JSON.parse(vStore));
      if (vItems) setCustomItems(JSON.parse(vItems));
      if (vTiers) setPriceTiersState(JSON.parse(vTiers));
      if (vStaff) setStaffNameHistory(JSON.parse(vStaff));
      if (vQr) setQrCodes(JSON.parse(vQr));
      if (vQrId) setSelectedQrId(JSON.parse(vQrId));
      setLoaded(true);
    });
  }, []);

  // Auto-save rooms whenever they change (after initial load)
  useEffect(() => {
    if (loaded) AsyncStorage.setItem('rooms', JSON.stringify(rooms));
  }, [rooms, loaded]);

  // Auto-save billHistory
  useEffect(() => {
    if (loaded) AsyncStorage.setItem('billHistory', JSON.stringify(billHistory));
  }, [billHistory, loaded]);

  // Auto-save customItems
  useEffect(() => {
    if (loaded) AsyncStorage.setItem('customItems', JSON.stringify(customItems));
  }, [customItems, loaded]);

  const addStaffName = useCallback((name: string) => {
    setStaffNameHistory(prev => {
      if (prev.includes(name)) return prev;
      const next = [name, ...prev].slice(0, 50);
      AsyncStorage.setItem('staffNames', JSON.stringify(next));
      return next;
    });
  }, []);

  const setPriceTiers = useCallback((tiers: ServicePriceTier[]) => {
    setPriceTiersState(tiers);
    AsyncStorage.setItem('priceTiers', JSON.stringify(tiers));
  }, []);

  const openRoom = useCallback((roomId: string) => {
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return {
        ...room,
        status: 'occupied' as const,
        startTime: new Date().toISOString(),
        items: customItems.map(item => ({
          ...item,
          remaining: item.defaultQty,
        })),
        services: [],
      };
    }));
  }, [customItems]);

  const closeRoom = useCallback((roomId: string, discount?: number, payment?: PaymentInfo) => {
    setRooms(prev => {
      const room = prev.find(r => r.id === roomId);
      
      // Save bill to history before closing
      if (room && room.status === 'occupied') {
        const endTime = new Date().toISOString();
        const startMs = new Date(room.startTime || endTime).getTime();
        const endMs = new Date(endTime).getTime();
        const elapsedHrsDecimal = Math.round((Math.max(0, endMs - startMs) / 3600000) * 1000) / 1000;

        const billItems = room.items
          .map(item => {
            const isHourly = item.category === 'hourly';
            const consumed = isHourly ? elapsedHrsDecimal : (item.defaultQty - item.remaining);
            return {
              id: item.id,
              name: item.name,
              emoji: item.emoji,
              imageUri: item.imageUri,
              unit: item.unit,
              initial: isHourly ? 0 : item.defaultQty,
              remaining: isHourly ? 0 : item.remaining,
              consumed,
              price: item.price,
              total: isHourly ? Math.round(consumed * item.price) : consumed * item.price,
            };
          })
          .filter(item => item.consumed > 0);
        
        // Calculate service bills
        const billServices: BillServiceItem[] = room.services
          .filter(svc => svc.time1)
          .map(svc => {
            const t1 = new Date(svc.time1!).getTime();
            const t2 = svc.time2 ? new Date(svc.time2).getTime() : endMs;
            const hours = Math.round((Math.max(0, t2 - t1) / 3600000) * 1000) / 1000; // 3 decimal
            return {
              name: svc.name,
              staffName: svc.staffName,
              price: svc.price,
              time1: svc.time1!,
              time2: svc.time2 || endTime,
              hours: Math.round(hours * 1000) / 1000,
              total: Math.round(hours * svc.price),
            };
          });

        const serviceTotal = billServices.reduce((s, sv) => s + sv.total, 0);
        const grandTotal = billItems.reduce((sum, item) => sum + item.total, 0) + serviceTotal;

        if (billItems.length > 0 || billServices.length > 0) {
          const entry: BillHistoryEntry = {
            id: `${roomId}-${Date.now()}`,
            roomName: room.name,
            startTime: room.startTime || endTime,
            endTime,
            closedAt: endTime,
            items: billItems,
            services: billServices.length > 0 ? billServices : undefined,
            grandTotal,
            discount: discount || 0,
            payment,
          };
          setBillHistory(h => [entry, ...h]);
        }
      }

      return prev.map(room => {
        if (room.id !== roomId) return room;
        return { ...room, status: 'available' as const, items: [], services: [], startTime: undefined };
      });
    });
  }, []);

  const updateRemaining = useCallback((roomId: string, itemId: string, remaining: number) => {
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return {
        ...room,
        items: room.items.map(item => {
          if (item.id !== itemId) return item;
          return { ...item, remaining: Math.max(0, Math.min(remaining, item.defaultQty)) };
        }),
      };
    }));
  }, []);

  const addItemQty = useCallback((roomId: string, itemId: string, addQty: number) => {
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return {
        ...room,
        items: room.items.map(item => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            defaultQty: item.defaultQty + addQty,
            remaining: item.remaining + addQty, // new items are all 'available'
          };
        }),
      };
    }));
  }, []);

  const addCustomRoomItem = useCallback((roomId: string, name: string, qty: number, price: number) => {
    const newItem: RoomItem = {
      id: `custom-${Date.now()}`,
      name,
      price,
      unit: 'phần',
      defaultQty: qty,
      category: 'extra',
      emoji: '🛒',
      remaining: 0, // all consumed
    };
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return { ...room, items: [...room.items, newItem] };
    }));
  }, []);

  const generateBill = useCallback((roomId: string): BillData | null => {
    const room = rooms.find(r => r.id === roomId);
    if (!room || room.status !== 'occupied') return null;

    const endTime = new Date().toISOString();
    const startMs = new Date(room.startTime || endTime).getTime();
    const endMs = new Date(endTime).getTime();
    const elapsedHrsDecimal = Math.round((Math.max(0, endMs - startMs) / 3600000) * 1000) / 1000;

    const billItems = room.items
      .map(item => {
        const isHourly = item.category === 'hourly';
        const consumed = isHourly ? elapsedHrsDecimal : (item.defaultQty - item.remaining);
        return {
          id: item.id,
          name: item.name,
          emoji: item.emoji,
          imageUri: item.imageUri,
          unit: item.unit,
          initial: isHourly ? 0 : item.defaultQty,
          remaining: isHourly ? 0 : item.remaining,
          consumed,
          price: item.price,
          total: isHourly ? Math.round(consumed * item.price) : consumed * item.price,
        };
      })
      .filter(item => item.consumed > 0);

    // Service billing
    const billServices: BillServiceItem[] = room.services
      .filter(svc => svc.time1)
      .map(svc => {
        const t1 = new Date(svc.time1!).getTime();
        const t2 = svc.time2 ? new Date(svc.time2).getTime() : endMs;
        const hours = Math.round((Math.max(0, t2 - t1) / 3600000) * 1000) / 1000;
        return {
          name: svc.name,
          staffName: svc.staffName,
          price: svc.price,
          time1: svc.time1!,
          time2: svc.time2 || endTime,
          hours,
          total: Math.round(hours * svc.price),
        };
      });

    const serviceTotal = billServices.reduce((s, sv) => s + sv.total, 0);

    return {
      roomName: room.name,
      startTime: room.startTime || endTime,
      endTime,
      items: billItems,
      services: billServices.length > 0 ? billServices : undefined,
      grandTotal: billItems.reduce((sum, item) => sum + item.total, 0) + serviceTotal,
    };
  }, [rooms]);

  const resetRoom = useCallback((roomId: string) => {
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return { ...room, items: room.items.map(item => ({ ...item, remaining: item.defaultQty })) };
    }));
  }, []);

  const clearHistory = useCallback(() => {
    setBillHistory([]);
    AsyncStorage.setItem('billHistory', JSON.stringify([]));
  }, []);

  const setSelectedTemplate = useCallback((id: string) => {
    setSelectedTemplateId(id);
    AsyncStorage.setItem('selectedTemplateId', JSON.stringify(id));
  }, []);

  const handleSetStoreInfo = useCallback((info: StoreInfo) => {
    setStoreInfo(info);
    AsyncStorage.setItem('storeInfo', JSON.stringify(info));
  }, []);

  const addItem = useCallback((item: ItemType) => {
    setCustomItems(prev => [...prev, item]);
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setCustomItems(prev => prev.filter(i => i.id !== itemId));
  }, []);

  const updateItem = useCallback((itemId: string, updates: Partial<ItemType>) => {
    setCustomItems(prev => prev.map(i => i.id === itemId ? { ...i, ...updates } : i));
  }, []);

  // Update price globally: customItems + all occupied rooms
  const updateItemPrice = useCallback((itemId: string, newPrice: number) => {
    // 1. Update in customItems (default for future rooms)
    setCustomItems(prev => prev.map(i => i.id === itemId ? { ...i, price: newPrice } : i));
    // 2. Update in all currently occupied rooms
    setRooms(prev => prev.map(room => {
      if (room.status !== 'occupied') return room;
      const hasItem = room.items.some(i => i.id === itemId);
      if (!hasItem) return room;
      return {
        ...room,
        items: room.items.map(i => i.id === itemId ? { ...i, price: newPrice } : i),
      };
    }));
  }, []);

  // ── Room CRUD ──

  const addRoom = useCallback((name: string) => {
    const id = `room-${Date.now()}`;
    setRooms(prev => [...prev, { id, name, status: 'available' as const, items: [], services: [] }]);
  }, []);

  const removeRoom = useCallback((roomId: string) => {
    setRooms(prev => {
      const room = prev.find(r => r.id === roomId);
      if (room && room.status === 'occupied') return prev;
      return prev.filter(r => r.id !== roomId);
    });
  }, []);

  const updateRoomName = useCallback((roomId: string, name: string) => {
    setRooms(prev => prev.map(r => r.id === roomId ? { ...r, name } : r));
  }, []);

  // ── Service CRUD ──

  const addService = useCallback((roomId: string, svc: HourlyService) => {
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return { ...room, services: [...room.services, svc] };
    }));
  }, []);

  const updateService = useCallback((roomId: string, svcId: string, updates: Partial<HourlyService>) => {
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return {
        ...room,
        services: room.services.map(s => s.id === svcId ? { ...s, ...updates } : s),
      };
    }));
  }, []);

  const removeService = useCallback((roomId: string, svcId: string) => {
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return { ...room, services: room.services.filter(s => s.id !== svcId) };
    }));
  }, []);

  const updateRoomStartTime = useCallback((roomId: string, startTime: string) => {
    setRooms(prev => prev.map(room => {
      if (room.id !== roomId) return room;
      return { ...room, startTime };
    }));
  }, []);

  // ── QR Code CRUD ──

  const addQrCode = useCallback((name: string, imageUri: string) => {
    setQrCodes(prev => {
      const next = [...prev, { id: `qr-${Date.now()}`, name, imageUri }];
      AsyncStorage.setItem('qrCodes', JSON.stringify(next));
      // Auto-select if first QR
      if (prev.length === 0) {
        setSelectedQrId(next[0].id);
        AsyncStorage.setItem('selectedQrId', JSON.stringify(next[0].id));
      }
      return next;
    });
  }, []);

  const removeQrCode = useCallback((id: string) => {
    setQrCodes(prev => {
      const next = prev.filter(q => q.id !== id);
      AsyncStorage.setItem('qrCodes', JSON.stringify(next));
      return next;
    });
    setSelectedQrId(prev => {
      if (prev === id) {
        AsyncStorage.setItem('selectedQrId', JSON.stringify(null));
        return null;
      }
      return prev;
    });
  }, []);

  const setSelectedQr = useCallback((id: string | null) => {
    setSelectedQrId(id);
    AsyncStorage.setItem('selectedQrId', JSON.stringify(id));
  }, []);

  return React.createElement(
    StoreContext.Provider,
    { value: { rooms, billHistory, pendingBill, selectedTemplateId, storeInfo, customItems, priceTiers, staffNameHistory, qrCodes, selectedQrId, openRoom, closeRoom, updateRemaining, generateBill, setPendingBill, resetRoom, clearHistory, setSelectedTemplate, setStoreInfo: handleSetStoreInfo, addItem, removeItem, updateItem, updateItemPrice, addRoom, removeRoom, updateRoomName, updateRoomStartTime, addItemQty, addCustomRoomItem, addService, updateService, removeService, setPriceTiers, addStaffName, addQrCode, removeQrCode, setSelectedQr } },
    children
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
