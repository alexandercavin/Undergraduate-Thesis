import { Button } from "@/components/ui/button";
import { Facebook, Instagram, Mail, BookOpen } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="hidden lg:block h-24 w-full border-t-2 border-slate-200 px-6 py-4">
      <div className="max-w-screen-lg mx-auto flex items-center justify-between h-full text-sm text-slate-600">
        {/* Kiri - Brand & Hak Cipta */}
        <div className="flex items-center gap-2">
          <BookOpen className="text-purple-600" />
          <span className="font-semibold text-purple-700">Literify</span>
          <span className="ml-4">&copy; 2025 Literify. All rights reserved.</span>
        </div>

        {/* Kanan - Link Sosial & Kontak */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="hover:text-purple-600">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">
              <Facebook />
            </a>
          </Button>
          <Button variant="ghost" size="icon" className="hover:text-purple-600">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">
              <Instagram />
            </a>
          </Button>
          <Button variant="ghost" size="icon" className="hover:text-purple-600">
            <a href="mailto:support@literify.com">
              <Mail />
            </a>
          </Button>
        </div>
      </div>
    </footer>
  );
};
