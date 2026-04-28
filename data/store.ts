import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { DEFAULT_ITEMS, ItemType } from './items';
import { StoreInfo, DEFAULT_STORE_INFO } from './bill-templates';

// ============ TYPES ============

export interface RoomItem extends ItemType {
  remaining: number;
}

export interface Room {
  id: string;
  name: string;
  status: 'available' | 'occupied';
  items: RoomItem[];
  startTime?: string;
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
  grandTotal: number;
}

// Bill history entry — saved when room is closed
export interface BillHistoryEntry extends BillData {
  id: string;           // unique ID
  closedAt: string;     // ISO timestamp when bill was finalized
}

// ============ DEFAULT ROOMS ============

const DEFAULT_ROOMS: Room[] = [
  { id: '1', name: 'Phòng 1', status: 'available', items: [] },
  { id: '2', name: 'Phòng 2', status: 'available', items: [] },
  { id: '3', name: 'Phòng 3', status: 'available', items: [] },
  { id: '4', name: 'Phòng 4', status: 'available', items: [] },
  { id: '5', name: 'Phòng 5', status: 'available', items: [] },
  { id: '6', name: 'Phòng 6', status: 'available', items: [] },
  { id: '7', name: 'Phòng VIP 1', status: 'available', items: [] },
  { id: '8', name: 'Phòng VIP 2', status: 'available', items: [] },
];

// ============ CONTEXT ============

interface StoreContextType {
  rooms: Room[];
  billHistory: BillHistoryEntry[];
  selectedTemplateId: string;
  storeInfo: StoreInfo;
  customItems: ItemType[];
  openRoom: (roomId: string) => void;
  closeRoom: (roomId: string) => void;
  updateRemaining: (roomId: string, itemId: string, remaining: number) => void;
  generateBill: (roomId: string) => BillData | null;
  resetRoom: (roomId: string) => void;
  clearHistory: () => void;
  setSelectedTemplate: (id: string) => void;
  setStoreInfo: (info: StoreInfo) => void;
  addItem: (item: ItemType) => void;
  removeItem: (itemId: string) => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [rooms, setRooms] = useState<Room[]>(DEFAULT_ROOMS);
  const [billHistory, setBillHistory] = useState<BillHistoryEntry[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('classic');
  const [storeInfo, setStoreInfo] = useState<StoreInfo>(DEFAULT_STORE_INFO);
  const [customItems, setCustomItems] = useState<ItemType[]>(DEFAULT_ITEMS);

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
      };
    }));
  }, [customItems]);

  const closeRoom = useCallback((roomId: string) => {
    setRooms(prev => {
      const room = prev.find(r => r.id === roomId);
      
      // Save bill to history before closing
      if (room && room.status === 'occupied') {
        const billItems = room.items
          .map(item => ({
            id: item.id,
            name: item.name,
            emoji: item.emoji,
            imageUri: item.imageUri,
            unit: item.unit,
            initial: item.defaultQty,
            remaining: item.remaining,
            consumed: item.defaultQty - item.remaining,
            price: item.price,
            total: (item.defaultQty - item.remaining) * item.price,
          }))
          .filter(item => item.consumed > 0);
        
        const grandTotal = billItems.reduce((sum, item) => sum + item.total, 0);

        if (billItems.length > 0) {
          const entry: BillHistoryEntry = {
            id: `${roomId}-${Date.now()}`,
            roomName: room.name,
            startTime: room.startTime || new Date().toISOString(),
            endTime: new Date().toISOString(),
            closedAt: new Date().toISOString(),
            items: billItems,
            grandTotal,
          };
          setBillHistory(h => [entry, ...h]); // newest first
        }
      }

      return prev.map(room => {
        if (room.id !== roomId) return room;
        return { ...room, status: 'available' as const, items: [], startTime: undefined };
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

  const generateBill = useCallback((roomId: string): BillData | null => {
    const room = rooms.find(r => r.id === roomId);
    if (!room || room.status !== 'occupied') return null;

    const billItems = room.items
      .map(item => ({
        id: item.id,
        name: item.name,
        emoji: item.emoji,
        imageUri: item.imageUri,
        unit: item.unit,
        initial: item.defaultQty,
        remaining: item.remaining,
        consumed: item.defaultQty - item.remaining,
        price: item.price,
        total: (item.defaultQty - item.remaining) * item.price,
      }))
      .filter(item => item.consumed > 0);

    return {
      roomName: room.name,
      startTime: room.startTime || new Date().toISOString(),
      endTime: new Date().toISOString(),
      items: billItems,
      grandTotal: billItems.reduce((sum, item) => sum + item.total, 0),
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
  }, []);

  const setSelectedTemplate = useCallback((id: string) => {
    setSelectedTemplateId(id);
  }, []);

  const handleSetStoreInfo = useCallback((info: StoreInfo) => {
    setStoreInfo(info);
  }, []);

  const addItem = useCallback((item: ItemType) => {
    setCustomItems(prev => [...prev, item]);
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setCustomItems(prev => prev.filter(i => i.id !== itemId));
  }, []);

  return React.createElement(
    StoreContext.Provider,
    { value: { rooms, billHistory, selectedTemplateId, storeInfo, customItems, openRoom, closeRoom, updateRemaining, generateBill, resetRoom, clearHistory, setSelectedTemplate, setStoreInfo: handleSetStoreInfo, addItem, removeItem } },
    children
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
