import {create} from "zustand"

type PracticeModalState = {
    isOpen: boolean;
    open: () => void;
    close: () => void;
}

export const usePracticeModal = create<PracticeModalState>((set) => ({
    isOpen: false, // true buat nge liat pas kita buat/styling  
    open: () => set({isOpen:true}),
    close: () => set({isOpen:false}),
}))