import {create} from "zustand"

type HeartsModalState = {
    isOpen: boolean;
    open: () => void;
    close: () => void;
}

export const useHeartsModal = create<HeartsModalState>((set) => ({
    isOpen: false, // true buat nge liat pas kita buat/styling  
    open: () => set({isOpen:true}),
    close: () => set({isOpen:false}),
}))