import {
  CartItem,
  Category,
  ModifierGroup,
  ModifierItem,
  PortionComponent,
  Product,
  SelectedModifier,
} from '../types';
import { PricingEngine } from './pricingEngine';

export interface PortionConfig {
  category: Category;
  products: Product[];
  bumbuGroup: ModifierGroup | null;
  bumbuRequired: boolean;
  bumbuMin: number;
  bumbuMax: number;
  extraGroups: ModifierGroup[];
}

export function getEffectiveCategoryModifierGroupId(
  category?: Category | null
): string | undefined {
  if (!category) return undefined;
  return category.batchModifierGroupId || undefined;
}

export function isPortionEnabledCategory(
  category?: Category | null,
  modifierGroups: ModifierGroup[] = []
): boolean {
  if (!category) return false;
  if (category.batchModifierEnabled === true) return true;
  if (category.batchModifierGroupId) {
    return modifierGroups.some((g) => g.id === category.batchModifierGroupId && g.isActive);
  }
  return false;
}

export function buildPortionConfigForCategory(
  category: Category,
  products: Product[],
  modifierGroups: ModifierGroup[]
): PortionConfig {
  const categoryProducts = products.filter(
    (p) => p.categoryId === category.id && p.isActive
  );

  const bumbuGroupId = getEffectiveCategoryModifierGroupId(category);
  const bumbuGroup =
    modifierGroups.find((g) => g.id === bumbuGroupId && g.isActive) || null;

  const extraGroupIdSet = new Set<string>();
  for (const prod of categoryProducts) {
    for (const gid of prod.modifierGroupIds || []) {
      if (gid !== bumbuGroupId) {
        extraGroupIdSet.add(gid);
      }
    }
  }

  const extraGroups = modifierGroups.filter(
    (g) => extraGroupIdSet.has(g.id) && g.isActive
  );

  const bumbuRequired =
    category.batchModifierRequired ?? bumbuGroup?.isRequired ?? false;
  const bumbuMin =
    category.batchModifierMinSelection ??
    bumbuGroup?.minSelection ??
    (bumbuRequired ? 1 : 0);
  const bumbuMax =
    category.batchModifierMaxSelection ?? bumbuGroup?.maxSelection ?? 1;

  return {
    category,
    products: categoryProducts,
    bumbuGroup,
    bumbuRequired,
    bumbuMin,
    bumbuMax,
    extraGroups,
  };
}

export function calculatePortionSummaryTotals(
  components: PortionComponent[],
  modifiers: SelectedModifier[]
): {
  totalPieces: number;
  itemsSubtotal: number;
  modifiersSubtotal: number;
  portionTotal: number;
} {
  const totalPieces = components.reduce((sum, c) => sum + c.quantity, 0);
  const itemsSubtotal = components.reduce((sum, c) => sum + c.subtotal, 0);
  const modifiersSubtotal = PricingEngine.calculateModifiersPrice(modifiers);
  return {
    totalPieces,
    itemsSubtotal,
    modifiersSubtotal,
    portionTotal: itemsSubtotal + modifiersSubtotal,
  };
}

export function generatePortionTitle(
  existingCartItems: CartItem[] = [],
  excludeCartItemId?: string
): string {
  const usedNumbers = new Set<number>();
  for (const item of existingCartItems) {
    if (excludeCartItemId && item.cartItemId === excludeCartItemId) continue;
    if (item.isPortion && item.portion) {
      const match = /^Porsi\s+(\d+)/i.exec(item.portion.portionName);
      if (match) {
        usedNumbers.add(parseInt(match[1], 10));
      }
    }
  }
  let idx = 1;
  while (usedNumbers.has(idx)) {
    idx += 1;
  }
  return `Porsi ${String(idx).padStart(2, '0')}`;
}

export function createPortionCartItem(params: {
  category: Category;
  components: PortionComponent[];
  modifiers: SelectedModifier[];
  notes?: string;
  existingCartItems?: CartItem[];
  editingItem?: CartItem | null;
}): CartItem {
  const { category, components, modifiers, notes, existingCartItems = [], editingItem } = params;
  const totals = calculatePortionSummaryTotals(components, modifiers);
  const portionId = editingItem?.portion?.portionId || `portion_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const portionName =
    editingItem?.portion?.portionName ||
    generatePortionTitle(existingCartItems, editingItem?.cartItemId);
  const cartItemId = editingItem?.cartItemId || `cart_${portionId}`;
  const quantity = editingItem?.quantity || 1;
  const cleanNotes = notes?.trim() || undefined;

  return {
    cartItemId,
    productId: portionId,
    productName: `${portionName} • ${category.name}`,
    categoryId: category.id,
    basePrice: totals.portionTotal,
    unitPrice: totals.portionTotal,
    quantity,
    selectedModifiers: modifiers,
    modifiersPrice: totals.modifiersSubtotal,
    subtotal: totals.portionTotal * quantity,
    imageUrl: components[0]?.imageUrl,
    notes: cleanNotes,
    isPortion: true,
    portion: {
      portionId,
      portionName,
      categoryId: category.id,
      categoryName: category.name,
      components,
      modifiers,
      totalPieces: totals.totalPieces,
      itemsSubtotal: totals.itemsSubtotal,
      modifiersSubtotal: totals.modifiersSubtotal,
      portionTotal: totals.portionTotal,
      notes: cleanNotes,
    },
  };
}

export function getAllocatedProductQuantities(
  cartItems: CartItem[],
  excludeCartItemId?: string
): Record<string, number> {
  const allocated: Record<string, number> = {};
  for (const item of cartItems) {
    if (excludeCartItemId && item.cartItemId === excludeCartItemId) continue;
    if (item.isPortion && item.portion) {
      for (const comp of item.portion.components || []) {
        allocated[comp.productId] =
          (allocated[comp.productId] || 0) + comp.quantity * item.quantity;
      }
    } else if (item.productId) {
      allocated[item.productId] = (allocated[item.productId] || 0) + item.quantity;
    }
  }
  return allocated;
}

export function getAllocatedModifierQuantities(
  cartItems: CartItem[],
  excludeCartItemId?: string
): Record<string, number> {
  const allocated: Record<string, number> = {};
  for (const item of cartItems) {
    if (excludeCartItemId && item.cartItemId === excludeCartItemId) continue;
    const mods = item.isPortion && item.portion
      ? item.portion.modifiers || []
      : item.selectedModifiers || [];
    for (const mod of mods) {
      const key = `${mod.groupId}:${mod.item.id}`;
      allocated[key] = (allocated[key] || 0) + item.quantity;
    }
  }
  return allocated;
}

export function getRemainingStockForProduct(
  product: Product,
  cartItems: CartItem[],
  excludeCartItemId?: string
): number {
  if (product.stockEnabled !== true) return Infinity;
  const allocated = getAllocatedProductQuantities(cartItems, excludeCartItemId);
  const totalStock = Math.max(0, Math.floor(Number(product.stock) || 0));
  return Math.max(0, totalStock - (allocated[product.id] || 0));
}

export function getRemainingStockForModifier(
  groupId: string,
  modItem: ModifierItem,
  cartItems: CartItem[],
  excludeCartItemId?: string
): number {
  if (modItem.stockEnabled !== true) return Infinity;
  const allocated = getAllocatedModifierQuantities(cartItems, excludeCartItemId);
  const totalStock = Math.max(0, Math.floor(Number(modItem.stock) || 0));
  return Math.max(0, totalStock - (allocated[`${groupId}:${modItem.id}`] || 0));
}

export function revalidateCartForCheckout(
  cartItems: CartItem[],
  liveProducts: Product[],
  liveModifierGroups: ModifierGroup[]
): {
  isValid: boolean;
  errors: string[];
  revalidatedItems: CartItem[];
} {
  const errors: string[] = [];
  const productMap = new Map(liveProducts.map((p) => [p.id, p]));
  const groupMap = new Map(liveModifierGroups.map((g) => [g.id, g]));

  const totalProdNeeded: Record<string, number> = {};
  const totalModNeeded: Record<string, number> = {};

  for (const item of cartItems) {
    if (item.isPortion && item.portion) {
      for (const comp of item.portion.components || []) {
        totalProdNeeded[comp.productId] =
          (totalProdNeeded[comp.productId] || 0) + comp.quantity * item.quantity;
      }
      for (const mod of item.portion.modifiers || []) {
        const key = `${mod.groupId}:${mod.item.id}`;
        totalModNeeded[key] = (totalModNeeded[key] || 0) + item.quantity;
      }
    } else {
      totalProdNeeded[item.productId] =
        (totalProdNeeded[item.productId] || 0) + item.quantity;
      for (const mod of item.selectedModifiers || []) {
        const key = `${mod.groupId}:${mod.item.id}`;
        totalModNeeded[key] = (totalModNeeded[key] || 0) + item.quantity;
      }
    }
  }

  for (const [productId, needed] of Object.entries(totalProdNeeded)) {
    const prod = productMap.get(productId);
    if (!prod || !prod.isActive || !prod.isAvailable) {
      errors.push(`Produk "${prod?.name || productId}" sedang tidak tersedia.`);
      continue;
    }
    if (prod.stockEnabled === true) {
      const avail = Math.max(0, Math.floor(Number(prod.stock) || 0));
      if (needed > avail) {
        errors.push(`Stok "${prod.name}" hanya tersisa ${avail} pcs (dibutuhkan ${needed}).`);
      }
    }
  }

  for (const [modKey, needed] of Object.entries(totalModNeeded)) {
    const [groupId, modItemId] = modKey.split(':');
    const grp = groupMap.get(groupId);
    const mod = grp?.items.find((i) => i.id === modItemId);
    if (!mod || mod.isAvailable === false || mod.status === 'SOLD_OUT') {
      errors.push(`Opsi "${mod?.name || modItemId}" sedang habis.`);
      continue;
    }
    if (mod.stockEnabled === true) {
      const avail = Math.max(0, Math.floor(Number(mod.stock) || 0));
      if (needed > avail) {
        errors.push(`Stok opsi "${mod.name}" tersisa ${avail} (dibutuhkan ${needed}).`);
      }
    }
  }

  const revalidatedItems = cartItems.map((item) => {
    if (item.isPortion && item.portion) {
      const updatedComponents = item.portion.components.map((comp) => {
        const prod = productMap.get(comp.productId);
        if (!prod) return comp;
        const unitPrice = PricingEngine.calculateUnitPrice(prod, comp.quantity);
        return {
          ...comp,
          productName: prod.name,
          unitPrice,
          subtotal: unitPrice * comp.quantity,
        };
      });
      const updatedMods = item.portion.modifiers.map((mod) => {
        const grp = groupMap.get(mod.groupId);
        const liveMod = grp?.items.find((i) => i.id === mod.item.id);
        return liveMod ? { ...mod, item: liveMod } : mod;
      });
      const summary = calculatePortionSummaryTotals(updatedComponents, updatedMods);
      return {
        ...item,
        basePrice: summary.portionTotal,
        unitPrice: summary.portionTotal,
        selectedModifiers: updatedMods,
        modifiersPrice: summary.modifiersSubtotal,
        subtotal: summary.portionTotal * item.quantity,
        portion: {
          ...item.portion,
          components: updatedComponents,
          modifiers: updatedMods,
          ...summary,
        },
      };
    }

    const prod = productMap.get(item.productId);
    if (!prod) return item;
    const unitPrice = PricingEngine.calculateUnitPrice(prod, item.quantity);
    const updatedMods = item.selectedModifiers.map((mod) => {
      const grp = groupMap.get(mod.groupId);
      const liveMod = grp?.items.find((i) => i.id === mod.item.id);
      return liveMod ? { ...mod, item: liveMod } : mod;
    });
    const modifiersPrice = PricingEngine.calculateModifiersPrice(updatedMods);
    return {
      ...item,
      productName: prod.name,
      basePrice: prod.price,
      unitPrice,
      selectedModifiers: updatedMods,
      modifiersPrice,
      subtotal: (unitPrice + modifiersPrice) * item.quantity,
      wholesaleApplied: unitPrice < prod.price,
    };
  });

  return {
    isValid: errors.length === 0,
    errors,
    revalidatedItems,
  };
}
