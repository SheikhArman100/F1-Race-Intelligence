import { create } from 'zustand';

export type PrimaryNavSection = 'historical' | 'intelligence' | 'eras' | 'resources';

interface LayoutState {
  selectedPrimaryItem: PrimaryNavSection;
  setSelectedPrimaryItem: (item: PrimaryNavSection) => void;
}

export const useLayoutStore = create<LayoutState>((set) => ({
  selectedPrimaryItem: 'historical',
  setSelectedPrimaryItem: (item) => set({ selectedPrimaryItem: item }),
}));
